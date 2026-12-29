import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "tsdown";
import ts from "typescript";
import * as vite from "vite";
import { packages, workspace } from "./packages.mjs";

const artifacts = path.join(workspace, ".artifacts");
const consumer = mkdtempSync(path.join(tmpdir(), "grant-consumer-"));

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

/** Puts a package that passed next to its checksum, where publish.yml finds it. */
const stage = ({ name }, tarball) => {
  const directory = path.join(artifacts, "release", name);
  const file = path.basename(tarball);
  const hash = createHash("sha256").update(readFileSync(tarball)).digest("hex");

  mkdirSync(directory, { recursive: true });
  copyFileSync(tarball, path.join(directory, file));
  writeFileSync(path.join(directory, "SHA256SUMS"), `${hash}  ${file}\n`);
};

const listEntries = ({ exports = {}, bin = {} }) =>
  [
    ...Object.values(exports).flatMap((entry) => Object.values(entry)),
    ...Object.values(bin),
  ].map((file) => path.normalize(file));

/** What an app downloads for this, in bytes, minified and with gzip. */
const measure = async (code) => {
  const entry = path.join(consumer, "measured.js");

  writeFileSync(entry, code);

  const { bundles } = await build({
    config: false,
    cwd: consumer,
    entry: { measured: entry },
    platform: "neutral",
    minify: true,
    dts: false,
    write: false,
    clean: false,
    logLevel: "error",
    // React and the others are there already.
    deps: {
      alwaysBundle: [/^@priemskiyyy/],
      neverBundle: [/^(?:react|vue|solid-js|@orpc)/],
    },
  });

  return gzipSync(
    bundles
      .flatMap(({ chunks }) => chunks.map((chunk) => chunk.code ?? ""))
      .join(""),
  ).byteLength;
};

// A little more than it is today, so that nobody makes it heavy without noticing.
const SIZES = {
  "the core": {
    code: 'export { Grant, me, my, resource } from "@priemskiyyy/grant";',
    limit: 8_700,
  },
  "with React and HTTP": {
    code: 'export { Grant, me, my, resource } from "@priemskiyyy/grant"; export { http, wake } from "@priemskiyyy/grant-http"; export { GrantProvider, useRights } from "@priemskiyyy/grant-react";',
    limit: 9_800,
  },
};

/** What each package stands on. An app brings it, and here it comes from the workspace. */
const PEERS = [
  ["drizzle", "drizzle-orm"],
  ["effect", "effect"],
  ["hono", "hono"],
  ["orpc", "@orpc/client"],
  ["orpc", "@orpc/contract"],
  ["orpc", "@orpc/server"],
  ["react", "react"],
  ["react", "react-dom"],
  ["react", "@types/react"],
  ["react", "@types/react-dom"],
  ["simulcast", "@priemskiyyy/simulcast"],
  ["solid", "solid-js"],
  ["svelte", "svelte"],
  ["vue", "vue"],
];

const COMPILERS = [
  "node_modules/.bin/tsc",
  "tools/typescript-7/node_modules/.bin/tsc",
];

const APP = [
  "grant.ts",
  "app.ts",
  "screen.ts",
  "vue.ts",
  "solid.ts",
  "rpc.ts",
  "svelte",
];

/** The files that put a button on a screen. Each of them says once which Grant it means. */
const SCREENS = ["screen.ts", "vue.ts", "solid.ts"];

const ANSWER = [
  "role",
  true,
  200,
  403,
  403,
  404,
  '{"isAll":true}',
  "Never",
  "function",
  "function",
  [],
  [],
  true,
];

/** What `rpc.ts` tells each person who wants to delete something. */
const TOLD = [
  "f1",
  { status: "forbidden", because: "never", rule: "locked" },
  { status: "forbidden", because: "role" },
  { status: "notFound" },
];

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

// The compiler copies what `Schema.TaggedError` of Effect gives into the declaration of each error. Its `readonly` is Effect's.
const EFFECT_BASE = /^declare const \w+_base: Schema\.Class</;

const copy = (from, to = from) =>
  cpSync(
    path.join(workspace, "scripts/consumer", from),
    path.join(consumer, to),
    { recursive: true },
  );

/** Puts what the workspace has into the app, under the name that an app knows. */
const lend = (from, name) => {
  const place = path.join(consumer, "node_modules", name);

  mkdirSync(path.dirname(place), { recursive: true });
  rmSync(place, { recursive: true, force: true });
  symlinkSync(path.join(workspace, "packages", from), place);
};

/** The installed command, on files that nobody has compiled, and that were written for a bundler. */
const verifyCommand = () => {
  const command = (...args) => {
    const { status, stdout, stderr } = spawnSync(
      "node_modules/.bin/grant",
      args,
      { cwd: consumer, encoding: "utf8", timeout: 60_000 },
    );

    return { status, stdout, stderr };
  };

  const change = (file, before, after) => {
    const place = path.join(consumer, file);
    const text = readFileSync(place, "utf8");

    assert(text.includes(before), `${file} has no ${before}`);
    writeFileSync(place, text.replace(before, after));
  };

  copy("command", ".");

  const listed = command("list");

  assert.equal(listed.status, 0, listed.stderr);
  assert.match(listed.stdout, /^folder\.delete by editor {2}owner is me\n/);
  assert.match(
    listed.stderr,
    /somebody talks\nsomebody writes\nsomebody imports it/,
  );
  assert.equal(command("lock", "--check").status, 2);
  assert.equal(command("lock").status, 0);
  assert.equal(command("lock", "--check").status, 0);

  const why = command("why", "ada", "folder.delete", "f2", "--json");

  assert.equal(JSON.parse(why.stdout).decision.because, "row", why.stderr);

  const attacked = command("attack");

  assert.equal(attacked.status, 0, attacked.stdout + attacked.stderr);
  assert.match(attacked.stdout, /^Sent \d+ requests\./);
  assert.equal(command("plant").status, 0);

  // Somebody lets every editor delete everything.
  change("src/grant.ts", "delete: { owner: me }", 'delete: "always"');

  const looser = command("lock", "--check");

  assert.equal(looser.status, 1, looser.stderr);
  assert.match(looser.stdout, /more: folder\.delete by editor/);

  // The route forgot to ask.
  change("grant.config.ts", 'status === "yes"', 'status !== "unknown"');

  const open = command("attack", "--json");

  assert.equal(open.status, 1, open.stderr);
  assert(JSON.parse(open.stdout).problems.length > 3);

  writeFileSync(path.join(consumer, "grant.config.ts"), "process.exit(0);\n");

  const gone = command("list");

  assert.equal(gone.status, 2);
  assert.match(gone.stderr, /The process ended before there was a report\./);
};

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );

  const visit = (node) => {
    if (
      ts.isVariableStatement(node) &&
      EFFECT_BASE.test(node.getText(source))
    ) {
      return;
    }

    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

try {
  mkdirSync(artifacts, { recursive: true });
  rmSync(path.join(artifacts, "release"), { recursive: true, force: true });

  const tarballs = packages.map(({ directory, manifest }) => {
    const root = path.join(workspace, directory);

    run("pnpm", ["exec", "publint", "--strict", directory], workspace);

    const [packed] = JSON.parse(
      run(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", artifacts],
        root,
      ),
    );

    const files = packed.files.map((file) => file.path);

    for (const required of ["README.md", "LICENSE", ...listEntries(manifest)]) {
      assert(files.includes(required), `${manifest.name} ships no ${required}`);
    }

    assert.deepEqual(
      files.filter((file) =>
        /^src\/|\.(?:test|fixture|contracts)\.|\/contracts\//.test(file),
      ),
      [],
      `${manifest.name} ships files that nobody needs`,
    );

    for (const field of ["dependencies", "optionalDependencies"]) {
      assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
    }

    // npm hands this on as it is, and then nobody can install it.
    for (const [peer, range] of Object.entries(
      manifest.peerDependencies ?? {},
    )) {
      assert(
        !range.startsWith("workspace:"),
        `${manifest.name} wants ${peer} from a workspace`,
      );
    }

    assert(
      manifest.scripts?.["lint:typescript"] !== undefined,
      `${manifest.name} has no lint:typescript, so nobody checks its types`,
    );

    // Only what is shipped, because the build of Svelte leaves its tests beside it.
    for (const file of files) {
      const source = path.join(root, file);

      if (!/^dist\/.+\.(?:js|d\.ts)$/.test(file)) {
        continue;
      }

      const { importedFiles } = ts.preProcessFile(readFileSync(source, "utf8"));

      assert(
        !importedFiles.some(({ fileName }) => fileName.startsWith("src/")),
        `${file} kept the src alias`,
      );

      if (file.endsWith(".d.ts")) {
        verifyDeclaration(source);
      }
    }

    return path.join(artifacts, packed.filename);
  });

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);

  for (const [name, peer] of PEERS) {
    lend(`${name}/node_modules/${peer}`, peer);
  }

  // TypeScript 7 reads a `.svelte` file with this.
  lend(
    "../node_modules/@sveltejs/ts-content-mapper",
    "@sveltejs/ts-content-mapper",
  );

  for (const file of APP) {
    copy(file);
  }

  writeFileSync(
    path.join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        exactOptionalPropertyTypes: true,
        noUncheckedIndexedAccess: true,
        // Drizzle and Effect are not ours to check.
        skipLibCheck: true,
        allowImportingTsExtensions: true,
        rewriteRelativeImportExtensions: true,
        declaration: true,
        outDir: "out",
        rootDir: ".",
        target: "es2022",
        module: "nodenext",
        lib: ["es2022", "dom"],
        types: [],
      },
      include: ["*.ts", "slips/*.ts"],
    }),
  );

  const slips = readdirSync(path.join(workspace, "scripts/consumer/slips"));

  const compile = (compiler) => {
    const { stdout, status } = spawnSync(
      path.join(workspace, compiler),
      ["-p", "."],
      { cwd: consumer, encoding: "utf8" },
    );

    return { status, errors: stdout };
  };

  const verifyTypes = (compiler) => {
    copy("slips");

    const { errors } = compile(compiler);

    for (const slip of slips) {
      const [, code] = readFileSync(
        path.join(consumer, "slips", slip),
        "utf8",
      ).match(/^\/\/ (TS\d+)/);

      const found = Array.from(
        errors.matchAll(/^slips\/([\w.]+)\(\d+,\d+\): error (TS\d+)/gm),
        ([, file, error]) => ({ file, error }),
      ).flatMap(({ file, error }) => (file === slip ? [error] : []));

      assert.deepEqual(found, [code], `${slip} with ${compiler}:\n${errors}`);
    }

    rmSync(path.join(consumer, "slips"), { recursive: true });

    const { status, errors: left } = compile(compiler);

    assert.equal(status, 0, `${compiler}:\n${left}`);

    // What a library publishes must not name a file inside of Grant.
    assert.doesNotMatch(
      readFileSync(path.join(consumer, "out/app.d.ts"), "utf8"),
      /dist/,
    );
  };

  // As it is, because Node takes the types away itself.
  const verifyRun = () => {
    assert.deepEqual(JSON.parse(run("node", ["app.ts"])), ANSWER);
    assert.equal(run("node", ["screen.ts"]), "<button>yes</button>\n");
  };

  /** The other frameworks, which have nothing to do with the version of Hono. */
  const verifyScreens = async () => {
    assert.match(run("node", ["vue.ts"]), /<button>yes<\/button>/);
    assert.equal(run("node", ["solid.ts"]), "yes\n");
    assert.deepEqual(JSON.parse(run("node", ["rpc.ts"])), TOLD);

    // No runtime reads a `.svelte` file, so an app of Svelte has a bundler.
    await vite.build({
      root: consumer,
      configFile: false,
      logLevel: "error",
      plugins: [svelte({ configFile: false })],
      build: { ssr: "svelte/main.js", outDir: "out-svelte" },
    });
    assert.match(
      run("node", ["out-svelte/main.js"]),
      /<button>\s*yes\s*<\/button>/,
    );
  };

  /** Only the compiler of Svelte knows what is in its files. */
  const verifySvelte = () => {
    for (const tool of [
      "packages/svelte/node_modules/.bin/svelte-check",
      "tools/typescript-7/node_modules/.bin/svelte-check",
    ]) {
      run(path.join(workspace, tool), [
        "--workspace",
        "svelte",
        "--tsconfig",
        "./tsconfig.json",
        "--fail-on-warnings",
      ]);
    }
  };

  COMPILERS.forEach(verifyTypes);
  verifyRun();
  await verifyScreens();
  verifySvelte();

  // The Hono before, with its own types.
  lend("hono/node_modules/hono-4", "hono");
  COMPILERS.forEach(verifyTypes);
  verifyRun();

  // An app that forgot `Register` hears so, and not `any`.
  for (const name of SCREENS) {
    const screen = path.join(consumer, name);

    writeFileSync(
      screen,
      readFileSync(screen, "utf8").replace(/^declare module .+?^\}$/ms, ""),
    );
  }

  for (const compiler of COMPILERS) {
    const { errors } = compile(compiler);

    for (const name of SCREENS) {
      assert.match(
        errors,
        new RegExp(`^${name}.+NothingRegistered`, "m"),
        errors,
      );
    }
  }

  verifyCommand();

  const sizes = [];

  for (const [name, { code, limit }] of Object.entries(SIZES)) {
    const size = await measure(code);

    assert(size <= limit, `${name} has ${size} bytes, and ${limit} are enough`);
    sizes.push(`${name} ${(size / 1000).toFixed(1)} KB`);
  }

  for (const [index, { manifest }] of packages.entries()) {
    stage(manifest, tarballs[index]);
  }

  console.log(
    `${packages.length} packages: packed, installed, run and type-checked on TypeScript 6 and 7, with Hono 4 and 5. ${sizes.join(", ")}`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
