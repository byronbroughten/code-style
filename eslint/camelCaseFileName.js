import { exportedClassIdsOf } from "./classFileName.js";
import {
  baseNameOf,
  isCamelCase,
  isPascalCase,
  isTestFile,
} from "./fileNames.js";

/** @typedef {import("estree").Program["body"]} ProgramBody */

// A file exporting a class is the class-file rule's; a static bundle or a type file may take its export's PascalCase name, and a test mirrors its subject's.
/** @type {import("eslint").Rule.RuleModule} */
export const camelCaseFileName = {
  meta: {
    type: "suggestion",
    messages: {
      camelCaseFileName:
        "A data, config or entry-point file is camelCase: rename `{{baseName}}`, or name a static bundle or type file for what it exports.",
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
        if (exportedNamesOf(node.body).includes(baseName)) return;
        context.report({
          loc: { line: 1, column: 0 },
          messageId: "camelCaseFileName",
          data: { baseName },
        });
      },
    };
  },
};

/**
 * @param {ProgramBody} body
 * @returns {string[]}
 */
function exportedNamesOf(body) {
  return body.flatMap((statement) => {
    if (statement.type !== "ExportNamedDeclaration") return [];
    if (statement.declaration) return declaredNamesOf(statement.declaration);
    return statement.specifiers.flatMap(({ exported }) =>
      exported.type === "Identifier" ? [exported.name] : [],
    );
  });
}

// TypeScript's declarations, an interface or a type alias, aren't estree's, so a name is read off whatever `id` the node has.
/**
 * @param {import("estree").Declaration} declaration
 * @returns {string[]}
 */
function declaredNamesOf(declaration) {
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations.flatMap(({ id }) =>
      id.type === "Identifier" ? [id.name] : [],
    );
  }
  /** @type {{ id?: { type: string, name?: string } | null }} */
  const named = declaration;
  return named.id?.type === "Identifier" && named.id.name !== undefined
    ? [named.id.name]
    : [];
}
