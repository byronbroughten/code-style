import { exportedClassIdsOf } from "./classFileName.js";
import {
  baseNameOf,
  isCamelCase,
  isPascalCase,
  isTestFile,
} from "./fileNames.js";

/** @typedef {import("estree").Program["body"]} ProgramBody */
// TypeScript's nodes, an interface, a type alias or an `as const`, aren't estree's, so they're read through this loose shape.
/** @typedef {{ type: string, id?: { type: string, name?: string } | null, exportKind?: string, expression?: unknown, properties?: LooseNode[], value?: LooseNode, shorthand?: boolean }} LooseNode */

const functionTypes = ["FunctionExpression", "ArrowFunctionExpression"];
const typeAssertions = ["TSAsExpression", "TSSatisfiesExpression"];
const typeDeclarations = ["TSInterfaceDeclaration", "TSTypeAliasDeclaration"];

// A file exporting a class is the class-file rule's; a static bundle or a type-only file may take its export's PascalCase name, and a test mirrors its subject's.
/** @type {import("eslint").Rule.RuleModule} */
export const camelCaseFileName = {
  meta: {
    type: "suggestion",
    messages: {
      camelCaseFileName:
        "A data, config or entry-point file is camelCase: rename `{{baseName}}`, or name a static bundle or type-only file for what it exports.",
    },
  },
  create(context) {
    return {
      /** @param {import("estree").Program} node */
      Program(node) {
        const baseName = baseNameOf(context.filename);
        if (isCamelCase(baseName)) return;
        if (exportedClassIdsOf(node.body).length > 0) return;
        if (isTestFile(context.filename) && isPascalCase(baseName)) return;
        if (isStaticBundle({ body: node.body, baseName })) return;
        if (isTypeOnlyFile({ body: node.body, baseName })) return;
        context.report({
          loc: { line: 1, column: 0 },
          messageId: "camelCaseFileName",
          data: { baseName },
        });
      },
    };
  },
};

// A static bundle exports an object of functions under the file's name, as `Str.ts` exports `Str`: methods, functions named in shorthand, or its subfolder's bundles spread in.
/**
 * @param {{ body: ProgramBody, baseName: string }} file
 * @returns {boolean}
 */
function isStaticBundle({ body, baseName }) {
  return body.some((statement) => {
    if (statement.type !== "ExportNamedDeclaration") return false;
    if (statement.declaration?.type !== "VariableDeclaration") return false;
    return statement.declaration.declarations.some(({ id, init }) => {
      if (id.type !== "Identifier" || id.name !== baseName) return false;
      let value = /** @type {LooseNode | null | undefined} */ (init);
      while (value && typeAssertions.includes(value.type)) {
        value = /** @type {LooseNode} */ (value.expression);
      }
      return (value?.properties ?? []).some(
        (property) =>
          property.type === "SpreadElement" ||
          property.shorthand === true ||
          functionTypes.includes(property.value?.type ?? ""),
      );
    });
  });
}

// A type-only file exports nothing but types, one of them under the file's name.
/**
 * @param {{ body: ProgramBody, baseName: string }} file
 * @returns {boolean}
 */
function isTypeOnlyFile({ body, baseName }) {
  /** @type {LooseNode[]} */
  const exports = body.filter(
    (statement) =>
      statement.type === "ExportNamedDeclaration" ||
      statement.type === "ExportAllDeclaration",
  );
  const typeNames = exports.flatMap(typeNameOf);
  const isEveryExportAType = exports.every(
    (statement) =>
      statement.exportKind === "type" || typeNameOf(statement).length > 0,
  );
  return isEveryExportAType && typeNames.includes(baseName);
}

/**
 * @param {LooseNode & { declaration?: LooseNode | null }} statement
 * @returns {string[]}
 */
function typeNameOf({ declaration }) {
  if (!declaration || !typeDeclarations.includes(declaration.type)) return [];
  return declaration.id?.name === undefined ? [] : [declaration.id.name];
}
