import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ignoredDirectories = new Set([
  ".git",
  "node_modules",
  ".nuxt",
  ".output",
  "dist",
  "coverage",
  ".cache",
  ".data",
]);
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory()
      ? ignoredDirectories.has(entry.name)
        ? []
        : files(path)
      : /\.(?:[cm]?tsx?|vue)$/.test(entry.name)
        ? [path]
        : [];
  });
}
function sources(path) {
  const text = readFileSync(path, "utf8");
  if (!path.endsWith(".vue"))
    return [ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)];
  return [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(
    (match, index) =>
      ts.createSourceFile(
        path + "." + index + ".ts",
        match[1],
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
      ),
  );
}
function typeOnlyImport(node) {
  if (!node.importClause) return false;
  if (node.importClause.isTypeOnly) return true;
  const named = node.importClause.namedBindings;
  return (
    !node.importClause.name &&
    !!named &&
    ts.isNamedImports(named) &&
    named.elements.every((element) => element.isTypeOnly)
  );
}
const application = files(root).filter(
  (path) => !relative(root, path).replaceAll("\\", "/").startsWith("types/"),
);

test("application declarations and structural contracts are centralized under types/", () => {
  const violations = [];
  for (const path of application) {
    const rel = relative(root, path).replaceAll("\\", "/");
    for (const source of sources(path)) {
      assert.equal(source.parseDiagnostics.length, 0, rel + ": syntax errors");
      function visit(node) {
        if (
          ts.isTypeAliasDeclaration(node) ||
          ts.isInterfaceDeclaration(node) ||
          ts.isEnumDeclaration(node) ||
          ts.isTypeLiteralNode(node) ||
          ts.isMappedTypeNode(node) ||
          ts.isNonNullExpression(node) ||
          node.kind === ts.SyntaxKind.AnyKeyword
        ) {
          const line =
            source.getLineAndCharacterOfPosition(node.getStart(source)).line +
            1;
          violations.push(rel + ":" + line + " " + ts.SyntaxKind[node.kind]);
        }
        if (
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier)
        ) {
          const spec = node.moduleSpecifier.text;
          if (/(^|\/)types\//.test(spec) && !typeOnlyImport(node))
            violations.push(
              rel + ": use explicit type-only imports from types/",
            );
          if (rel.startsWith("app/") && /(^|\/)types\/server\//.test(spec))
            violations.push(
              rel + ": client must not depend on server-only contracts",
            );
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  assert.deepEqual(violations, []);
});

test("central contracts are type-only modules, not a runtime barrel or ambient globals", () => {
  const violations = [];
  const registry = files(join(root, "types"));
  assert.ok(registry.length >= 6);
  for (const path of registry) {
    const rel = relative(root, path);
    for (const source of sources(path)) {
      assert.equal(source.parseDiagnostics.length, 0, rel + ": syntax errors");
      function check(node) {
        if (node.kind === ts.SyntaxKind.AnyKeyword)
          violations.push(rel + ": explicit any");
        if (
          !rel.replaceAll("\\", "/").startsWith("types/server/") &&
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier) &&
          /(^|\/)server\//.test(node.moduleSpecifier.text)
        ) {
          violations.push(rel + ": public contract imports a private module");
        }
        ts.forEachChild(node, check);
      }
      check(source);
      for (const statement of source.statements) {
        const valid =
          ts.isInterfaceDeclaration(statement) ||
          ts.isTypeAliasDeclaration(statement) ||
          (ts.isImportDeclaration(statement) && typeOnlyImport(statement)) ||
          (ts.isExportDeclaration(statement) && statement.isTypeOnly);
        if (!valid) violations.push(rel + ": " + ts.SyntaxKind[statement.kind]);
      }
    }
  }
  assert.deepEqual(violations, []);
});
