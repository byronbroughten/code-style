import { baseNameOf } from "./fileNames.js";

/** @typedef {import("estree").Program["body"]} ProgramBody */

/** @type {import("eslint").Rule.RuleModule} */
export const classFileName = {
  meta: {
    type: "suggestion",
    messages: {
      classFileName:
        "A class file is named for its exported class, in PascalCase: `{{name}}` belongs in `{{name}}.ts`.",
    },
  },
  create(context) {
    return {
      /** @param {import("estree").Program} node */
      Program(node) {
        const baseName = baseNameOf(context.filename);
        for (const classId of exportedClassIdsOf(node.body)) {
          if (classId.name === baseName) continue;
          context.report({
            node: classId,
            messageId: "classFileName",
            data: { name: classId.name },
          });
        }
      },
    };
  },
};

// The name of each class the file exports, declared as exported or named in a local `export { … }`.
/**
 * @param {ProgramBody} body
 * @returns {import("estree").Identifier[]}
 */
export function exportedClassIdsOf(body) {
  const localClasses = new Set(
    body.flatMap((statement) =>
      statement.type === "ClassDeclaration" ? [statement.id.name] : [],
    ),
  );
  /** @type {import("estree").Identifier[]} */
  const classIds = [];
  for (const statement of body) {
    if (statement.type !== "ExportNamedDeclaration") continue;
    if (statement.declaration?.type === "ClassDeclaration") {
      classIds.push(statement.declaration.id);
    }
    if (statement.source) continue;
    for (const { local } of statement.specifiers) {
      if (local.type === "Identifier" && localClasses.has(local.name)) {
        classIds.push(local);
      }
    }
  }
  return classIds;
}
