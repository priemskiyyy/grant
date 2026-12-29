import { Grant } from "src/Grant";
import { FOLDER, resources } from "src/laws/office.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestGrant } from "src/mock/createTestGrant";
import { expect, test } from "vitest";

const settle = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

test("a server in your hands", async () => {
  const server = createMockAdapter<typeof resources>();
  const grant = new Grant({ resources, adapter: server.adapter });
  const rename = () => grant.rights.get().folder.rename(FOLDER).status;

  expect(server.isListening()).toBe(false);
  await grant.start({ who: "ada" });
  expect(server.isListening()).toBe(true);
  expect(rename()).toBe("no");

  server.pause();
  server.pause();
  server.change({
    who: { id: "ada" },
    held: [{ role: "editor", on: "everywhere" }],
  });
  await settle();
  expect(rename()).toBe("no");
  expect(grant.status.get()).toEqual({ status: "loading" });

  server.resume();
  server.resume();
  await settle();
  expect(rename()).toBe("yes");

  const error = new Error("offline");

  server.fail(error);
  await grant.refresh();
  expect(grant.status.get()).toEqual({
    status: "failed",
    error,
    hasRights: true,
  });
  expect(rename()).toBe("yes");
  expect(server.asked).toEqual(["ada", "ada", "ada"]);

  grant.dispose();
  expect(server.isListening()).toBe(false);
});

test("a screen in every state", async () => {
  const { grant, become, fail, forget } = createTestGrant(resources, {
    now: () => 1_000,
  });

  const rename = () => grant.rights.get().folder.rename(FOLDER).status;

  expect(rename()).toBe("unknown");

  await become({ role: "viewer", on: "everywhere" });
  expect(rename()).toBe("no");

  await become(
    { role: "viewer", on: "everywhere" },
    { role: "editor", on: { type: "folder", id: "f" } },
  );
  expect(rename()).toBe("yes");

  await become({ role: "editor", on: "everywhere", until: 1_000 });
  expect(rename()).toBe("no");

  await become({ role: "editor", on: "everywhere" });
  await fail();
  expect(rename()).toBe("yes");
  expect(grant.status.get()).toMatchObject({ status: "failed" });

  forget();
  expect(rename()).toBe("unknown");
  await become();
  expect(rename()).toBe("no");
  forget();
});

test("a screen that fails before anything was known", async () => {
  const { grant, fail, forget } = createTestGrant(resources, {
    who: { id: "ada" },
  });

  await fail();
  expect(grant.rights.get().folder.read(FOLDER)).toEqual({
    status: "unknown",
    because: "rights",
  });
  expect(grant.status.get()).toMatchObject({ hasRights: false });
  expect(grant.diagnostics.get().who).toBe("ada");
  forget();
});
