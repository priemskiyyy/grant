import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { workspace } from "./packages.mjs";

// Bundles `examples/expo` with Metro, as an app of yours is, and lets Hermes compile it. Nothing runs: this says that every file is found, and that the engine of a phone can read it. Only a phone says more.

const app = path.join(workspace, "examples/expo");
const output = path.join(workspace, ".artifacts/phone");

/** The packages as they are published, and the rules of the desk itself. */
const PARTS = [
  "packages/core/dist/",
  "packages/http/dist/",
  "packages/react/dist/",
  "examples/desk/src/resources.ts",
  "/winter/fetch/index.js",
];

rmSync(output, { recursive: true, force: true });

const bundle = async (platform) => {
  const directory = path.join(output, platform);

  await promisify(execFile)(
    process.execPath,
    [
      path.join(app, "node_modules/expo/bin/cli"),
      "export",
      ...["--platform", platform],
      ...["--output-dir", directory],
      "--source-maps",
    ],
    {
      cwd: app,
      env: {
        ...process.env,
        CI: "1",
        EXPO_NO_TELEMETRY: "1",
        EXPO_OFFLINE: "1",
      },
    },
  );

  const { fileMetadata } = JSON.parse(
    readFileSync(path.join(directory, "metadata.json"), "utf8"),
  );

  const file = path.join(directory, fileMetadata[platform].bundle);

  assert(file.endsWith(".hbc"), `Hermes did not compile ${file}`);

  const { sources } = JSON.parse(readFileSync(`${file}.map`, "utf8"));

  for (const part of PARTS) {
    assert(
      sources.some((source) => source.includes(part)),
      `${part} is not in the bundle for ${platform}`,
    );
  }

  // Two of them would be two contexts, and then no provider is found.
  const copies = new Set(
    sources.filter((source) => source.endsWith("/react/index.js")),
  );

  assert.equal(copies.size, 1, `React is ${copies.size} times in ${platform}`);
};

await Promise.all(["ios", "android"].map(bundle));

console.log(
  "The phone app is bundled with Metro and compiled with Hermes, for iOS and for Android. No phone was asked.",
);
