import { spawnSync } from "node:child_process";
import path from "node:path";
import { workspace } from "./packages.mjs";

// `GRANT_RUNS=5000 pnpm test:tear` plays more stories, and another GRANT_SEED other ones. Tear needs Bun, and finds the models by itself. They import `src/...`, which Bun resolves through the tsconfig of the package it runs in.
const { GRANT_RUNS = "300", GRANT_SEED = `${Date.now() % 1_000_000}` } =
  process.env;

const { status, stdout, stderr } = spawnSync(
  path.join(workspace, "node_modules/.bin/tear"),
  ["test", "--runs", GRANT_RUNS, "--seed", GRANT_SEED],
  { cwd: path.join(workspace, "packages/core"), encoding: "utf8" },
);

if (status !== 0) {
  console.error(
    `${stdout}\n${stderr}\nAgain: GRANT_SEED=${GRANT_SEED} GRANT_RUNS=${GRANT_RUNS} pnpm test:tear`,
  );
  process.exit(1);
}

console.log(`${GRANT_RUNS} stories, and every listener did what it liked.`);
