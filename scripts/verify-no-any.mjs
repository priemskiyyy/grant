import path from "node:path";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";

// ESLint sees only the written keyword. This walks what TypeScript inferred, in the sources, and fails on every name, written type and answer of a function that is `any` or has one inside, although nobody wrote it there. What a user reads in a hover is the same.

/** A component of Vue or Svelte is `any` for TypeScript, by the word of these two. So their tests are left out, and what ships is not. */
const VAGUE = /^packages\/(?:vue|svelte)\/src\/.+\.(?:test|fixture)\.ts$/;

const findings = [];
let count = 0;

const isName = (node) =>
  (ts.isParameter(node) ||
    ts.isVariableDeclaration(node) ||
    ts.isPropertyDeclaration(node) ||
    ts.isPropertySignature(node) ||
    ts.isBindingElement(node)) &&
  ts.isIdentifier(node.name);

// The parts of a template and of a heritage clause are type nodes too, but no types of their own.
const isWrittenType = (node) =>
  ts.isTypeNode(node) &&
  !ts.isExpressionWithTypeArguments(node) &&
  !ts.isTemplateLiteralTypeSpan(node);

const isFromLibrary = (symbol) =>
  symbol?.declarations?.[0]
    ?.getSourceFile()
    .fileName.includes("/node_modules/") ?? false;

for (const { directory } of packages) {
  const root = path.join(workspace, directory);

  const { config } = ts.readConfigFile(
    path.join(root, "tsconfig.json"),
    ts.sys.readFile,
  );

  const { fileNames, options } = ts.parseJsonConfigFileContent(
    config,
    ts.sys,
    root,
  );

  const program = ts.createProgram({ rootNames: fileNames, options });
  const checker = program.getTypeChecker();

  const holdsAny = (type, seen = new Set()) => {
    if (type.flags & ts.TypeFlags.Any) {
      return true;
    }

    if (seen.has(type)) {
      return false;
    }

    seen.add(type);

    const isReference = type.objectFlags & ts.ObjectFlags.Reference;

    // `Context<Env>` of Hono is `Context<Env, any, {}>`. What a class says about itself when nobody asks is up to its library.
    const isDefault = (part, index) => {
      const fallback = type.target.typeParameters?.[index]?.getDefault();

      return part === fallback && isFromLibrary(type.symbol);
    };

    return [
      ...(type.isUnionOrIntersection() ? type.types : []),
      ...(type.aliasTypeArguments ?? []),
      ...(isReference
        ? checker
            .getTypeArguments(type)
            .filter((part, index) => !isDefault(part, index))
        : []),
    ].some((part) => holdsAny(part, seen));
  };

  const getAnswers = (node) => {
    const signature = checker.getSignatureFromDeclaration(node);

    if (signature === undefined) {
      return [];
    }

    return [checker.getReturnTypeOfSignature(signature)];
  };

  const getTypes = (node) => {
    if (isName(node)) {
      return [checker.getTypeAtLocation(node)];
    }

    if (ts.isFunctionLike(node)) {
      return getAnswers(node);
    }

    if (isWrittenType(node)) {
      return [checker.getTypeFromTypeNode(node)];
    }

    return [];
  };

  for (const source of program.getSourceFiles()) {
    const isOwn = source.fileName.startsWith(path.join(root, "src"));

    // A contract is wrong on purpose.
    if (
      !isOwn ||
      /\.contracts\.tsx?$/.test(source.fileName) ||
      VAGUE.test(path.relative(workspace, source.fileName))
    ) {
      continue;
    }

    const visit = (node) => {
      const types = getTypes(node);

      if (types.length > 0) {
        count += 1;
      }

      if (types.some((type) => holdsAny(type))) {
        const { line } = source.getLineAndCharacterOfPosition(
          node.getStart(source),
        );

        findings.push(
          `${path.relative(workspace, source.fileName)}:${line + 1}: any in "${node.getText(source).split("\n")[0]}"`,
        );
      }

      ts.forEachChild(node, visit);
    };

    visit(source);
  }
}

if (findings.length > 0) {
  console.error(findings.join("\n"));
  process.exit(1);
}

console.log(`None of ${count} names, types and answers is any.`);
