import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { createIo } from "src/utils/createIo";
import { expect, onTestFinished, test, vi } from "vitest";

const start = (files: { [name: string]: string }) => {
  const folder = mkdtempSync(path.join(tmpdir(), "grant-io-"));

  onTestFinished(() => rmSync(folder, { recursive: true }));

  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    writeFileSync(path.join(folder, name), text);
  }

  const stdout = new PassThrough();
  const stderr = new PassThrough();
  const prepare = vi.fn();

  return {
    folder,
    stdout,
    stderr,
    prepare,
    io: createIo(folder, { stdout, stderr, prepare }),
  };
};

test("finds the config under its usual name, and prepares its folder first", async () => {
  const { io, folder, prepare } = start({
    "grant.config.mjs": "export default { grant: 1 };",
  });

  await expect(io.load(null)).resolves.toMatchObject({ default: { grant: 1 } });
  expect(prepare).toHaveBeenCalledExactlyOnceWith(folder);
});

test("files belong to the folder of the config, wherever somebody types", async () => {
  const { io } = start({
    "apps/server/grant.server.mjs": "export default {};",
    "apps/server/grant.lock.json": "the lock",
  });

  await io.load("apps/server/grant.server.mjs");

  expect(io.read("grant.lock.json")).toBe("the lock");
  expect(io.read("nothing.json")).toBeNull();

  io.write("new.json", "written");

  expect(io.read("new.json")).toBe("written");
});

test("says what is wrong with a config", async () => {
  const { io, folder } = start({
    "broken.mjs": 'throw new Error("No DATABASE_URL.");',
  });

  await expect(io.load(null)).rejects.toThrow(
    `There is no grant.config.ts in ${folder}. \`grant --help\` shows one.`,
  );
  await expect(io.load("other.ts")).rejects.toThrow("There is no other.ts in");
  await expect(io.load("broken.mjs")).rejects.toMatchObject({
    message: "broken.mjs could not be loaded.",
    cause: { message: "No DATABASE_URL." },
  });
});

test("the report and the mistakes go to two places", () => {
  const { io, stdout, stderr } = start({});

  io.out("fine");
  io.err("wrong");

  expect(`${stdout.read()}`).toBe("fine\n");
  expect(`${stderr.read()}`).toBe("wrong\n");
});
