import { baseNameOf } from "./fileNames.js";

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
export function exportedClassesOf(body) {
  const classes = new Map();
  for (const statement of body) {
    const declaration = classOf(statement);
    if (declaration?.id) classes.set(declaration.id.name, declaration);
  }
  const exported = [];
  for (const statement of body) {
    if (statement.type !== "ExportNamedDeclaration") continue;
    if (statement.declaration?.type === "ClassDeclaration") {
      exported.push({
        name: statement.declaration.id.name,
        reported: statement.declaration.id,
      });
    }
    if (statement.source) continue;
    for (const { local } of statement.specifiers) {
      if (classes.has(local.name)) {
        exported.push({ name: local.name, reported: local });
      }
    }
  }
  return exported;
}

function classOf(statement) {
  if (statement.type === "ClassDeclaration") return statement;
  return statement.type === "ExportNamedDeclaration" &&
    statement.declaration?.type === "ClassDeclaration"
    ? statement.declaration
    : undefined;
}
