import { baseNameOf } from "./fileNames.js";

/** @typedef {import("estree").Program["body"]} ProgramBody */
/** @typedef {{ name: string, reported: import("estree").Node }} ExportedClass */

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
        for (const { name, reported } of exportedClassesOf(node.body)) {
          if (name === baseName) continue;
          context.report({
            node: reported,
            messageId: "classFileName",
            data: { name },
          });
        }
      },
    };
  },
};

// Each class the file exports, declared as exported or named in a local `export { … }`.
/**
 * @param {ProgramBody} body
 * @returns {ExportedClass[]}
 */
export function exportedClassesOf(body) {
  const localClasses = new Set(
    body.flatMap((statement) =>
      statement.type === "ClassDeclaration" ? [statement.id.name] : [],
    ),
  );
  /** @type {ExportedClass[]} */
  const exported = [];
  for (const statement of body) {
    if (statement.type !== "ExportNamedDeclaration") continue;
    if (statement.declaration?.type === "ClassDeclaration") {
      const { id } = statement.declaration;
      exported.push({ name: id.name, reported: id });
    }
    if (statement.source) continue;
    for (const { local } of statement.specifiers) {
      if (local.type === "Identifier" && localClasses.has(local.name)) {
        exported.push({ name: local.name, reported: local });
      }
    }
  }
  return exported;
}
