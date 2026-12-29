import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";
import { writeAnswers } from "./writeAnswers.mjs";

// Compiles every `ts`, `tsx`, `vue` and `svelte` fence of the READMEs and the documentation against the built packages, so an example cannot drift from the API it shows. Where a line says what it gives, `writeAnswers.mjs` makes a test of it.
//
// A file is one application. A fence whose first line is `// src/grant.ts` is that module for the other fences. What a page imports from `src/...` and does not show comes from `examples/desk`, which is a real app with tests.

const output = path.join(workspace, ".artifacts", "snippets");
const FENCE = /^```(tsx?|vue|svelte)$/;
const NAME = /^(?:\/\/|<!--) (src\/[\w/.-]+)(?: -->)?$/;
// Any fence, also in a quote and in a list.
const OPENING = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*(?:`{3,}|~{3,})([^`~]*)$/;
const CLOSING = /^[\s>]*(?:`{3,}|~{3,})\s*$/;
// What looks like code to a reader, or does not say what it is.
const UNREAD = /^\W*(?:(?:[cm]?[jt]sx?|typescript|javascript|vue|svelte)\b|$)/i;

// The pages show libraries that the workspace itself does not need. This package has them.
const LENDER = path.join(workspace, "tests/snippets/node_modules");

// The app that the pages speak of. The second one has what only a page needs.
const APPS = ["tests/snippets/src", "examples/desk/src"].map((app) =>
  path.join(workspace, app),
);

/** TypeScript does not know their files, so their own compiler reads the whole page. */
const COMPILERS = [
  {
    extension: "vue",
    run: (directory) => [
      "node_modules/.bin/vue-tsc",
      ["--noEmit", "--pretty", "false", "-p", directory],
    ],
    // src/App.vue(3,10): error TS2322: Type ...
    finding: /^(.+?)\((\d+),\d+\): error (.+)$/gm,
  },
  {
    extension: "svelte",
    run: (directory) => [
      "packages/svelte/node_modules/.bin/svelte-check",
      [
        ["--workspace", directory],
        ["--tsconfig", path.join(directory, "tsconfig.json")],
        ["--output", "machine"],
      ].flat(),
    ],
    // 1703 ERROR "src/App.svelte" 3:10 "Type ..."
    finding: /^\d+ (?:ERROR|WARNING) "(.+?)" (\d+):\d+ (.+)$/gm,
  },
];

const REGISTER = path.join(workspace, "examples/desk/src/web/grant.ts");

const failures = [];
let checked = 0;
let answers = 0;

const listMarkdown = (directory) =>
  readdirSync(path.join(workspace, directory), {
    recursive: true,
    withFileTypes: true,
  }).flatMap(({ name, parentPath }) => {
    if (!name.endsWith(".md") || parentPath.includes("node_modules")) {
      return [];
    }

    return [path.relative(workspace, path.join(parentPath, name))];
  });

const readFences = (file) => {
  const fences = [];
  let open = null;

  for (const [index, text] of readFileSync(path.join(workspace, file), "utf8")
    .split("\n")
    .entries()) {
    if (open !== null && !CLOSING.test(text)) {
      open.body.push(text);
      continue;
    }

    if (open !== null) {
      fences.push(...(open.extension === undefined ? [] : [open]));
      open = null;
      continue;
    }

    const [opening, language] = text.match(OPENING) ?? [];

    if (opening === undefined) {
      continue;
    }

    const [, extension] = text.match(FENCE) ?? [];

    open = { file, line: index + 1, extension, body: [] };

    if (extension === undefined && UNREAD.test(language)) {
      failures.push(
        `${file}:${index + 1}: write this fence as \`\`\`ts, \`\`\`tsx, \`\`\`vue or \`\`\`svelte at the start of the line, or name its language, or nobody checks it`,
      );
    }
  }

  return fences;
};

/** What the compiler of Vue or of Svelte says about a page. */
const compileOwn = ({ run, finding }, { file, fences, directory, config }) => {
  writeFileSync(
    path.join(directory, "tsconfig.json"),
    JSON.stringify({ ...config, include: ["src", "*"] }),
  );

  const [command, args] = run(directory);

  const { status, stdout, stderr } = spawnSync(
    path.join(workspace, command),
    args,
    { cwd: directory, encoding: "utf8" },
  );

  const found = Array.from(
    stdout.matchAll(finding),
    ([, where, line, message]) => {
      const fence = fences.find(
        (one) => one.path === path.resolve(directory, where),
      );

      if (fence === undefined) {
        return `${where}:${line}: ${message}`;
      }

      return `${file}:${fence.line + Number(line)}: ${message}`;
    },
  );

  if (found.length === 0 && status !== 0) {
    return [`${file}: ${command} ended with ${status}: ${stdout}${stderr}`];
  }

  return found;
};

rmSync(output, { recursive: true, force: true });

const compilerOptions = {
  target: "ES2022",
  lib: ["ES2022", "DOM", "DOM.Iterable"],
  module: "ESNext",
  moduleResolution: "Bundler",
  strict: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  verbatimModuleSyntax: true,
  skipLibCheck: true,
  noEmit: true,
  // Node reads a config, and wants the ending.
  allowImportingTsExtensions: true,
  jsx: "react-jsx",
  types: ["node", "vite/client"],
};

/** Solid compiles its JSX itself. */
const SOLID_JSX = { jsx: "preserve", jsxImportSource: "solid-js" };

const paths = Object.fromEntries(
  packages.flatMap(({ directory, manifest }) =>
    Object.entries(manifest.exports).map(([entry, { types }]) => [
      path.posix.join(manifest.name, entry),
      [path.join(workspace, directory, types)],
    ]),
  ),
);

const files = [
  "README.md",
  ...listMarkdown("docs"),
  ...packages.flatMap(({ directory }) => listMarkdown(directory)),
];

for (const file of files) {
  const directory = path.join(output, file.replace(/\W+/g, "_"));
  const fences = readFences(file);
  const written = new Set();

  if (fences.length === 0) {
    continue;
  }

  for (const fence of fences) {
    const [, name] = fence.body[0]?.match(NAME) ?? [];
    const isModule = fence.extension.startsWith("ts");

    fence.path = path.join(
      directory,
      name ?? `line${fence.line}.${fence.extension}`,
    );

    if (written.has(fence.path)) {
      failures.push(`${file}:${fence.line}: a second fence is ${name} too`);
    }

    written.add(fence.path);
    mkdirSync(path.dirname(fence.path), { recursive: true });
    writeFileSync(
      fence.path,
      `${fence.body.join("\n")}\n${isModule ? "export {};\n" : ""}`,
    );

    const answered = isModule ? writeAnswers(fence.body.join("\n")) : null;

    if (answered !== null) {
      // Written after it compiled as it is, and run by Vitest.
      answers += answered.count;
      mkdirSync(path.join(directory, "src/answers"), { recursive: true });
      writeFileSync(
        path.join(directory, `src/answers/line${fence.line}.test.ts`),
        answered.code,
      );
    }
  }

  symlinkSync(LENDER, path.join(directory, "node_modules"));

  const text = fences.flatMap(({ body }) => body).join("\n");

  const isRegistered =
    !text.includes("@priemskiyyy/grant-react") ||
    text.includes("interface Register");

  const config = {
    compilerOptions: {
      ...compilerOptions,
      ...(text.includes("@priemskiyyy/grant-solid") && SOLID_JSX),
      paths: {
        ...paths,
        "src/*": [path.join(directory, "src"), ...APPS].map((app) =>
          path.join(app, "*"),
        ),
      },
    },
  };

  const compiler = COMPILERS.find(({ extension }) =>
    fences.some((fence) => fence.extension === extension),
  );

  if (compiler !== undefined) {
    failures.push(...compileOwn(compiler, { file, fences, directory, config }));
    checked += fences.length;
    continue;
  }

  const program = ts.createProgram({
    // The hooks know the rules of an app because it said so once, and not in every example.
    rootNames: [
      ...fences.map((fence) => fence.path),
      ...(isRegistered ? [] : [REGISTER]),
    ],
    options: ts.convertCompilerOptionsFromJson(config.compilerOptions, LENDER)
      .options,
  });

  const diagnostics = ts.getPreEmitDiagnostics(program);

  for (const { file: source, messageText } of diagnostics) {
    if (!written.has(source?.fileName)) {
      failures.push(
        `${source?.fileName ?? file}: ${ts.flattenDiagnosticMessageText(messageText, "\n")}`,
      );
    }
  }

  for (const fence of fences) {
    const own = diagnostics.filter(
      (diagnostic) => diagnostic.file?.fileName === fence.path,
    );

    checked += 1;

    for (const { start, file: source, messageText, code } of own) {
      const { line } = source.getLineAndCharacterOfPosition(start ?? 0);

      failures.push(
        `${file}:${fence.line + line + 1}: TS${code} ${ts.flattenDiagnosticMessageText(messageText, "\n")}`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(
  `${checked} snippets in ${files.length} files compile, and none is skipped. They say ${answers} times what a line gives.`,
);
