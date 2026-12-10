// An overload is a bodiless signature beside a same-named implementation; an ambient declaration has no implementation, so it passes.
/** @type {import("eslint").Rule.RuleModule} */
export const noOverload = {
  meta: {
    type: "suggestion",
    messages: {
      overload:
        "No overload loosens a constraint for one caller: a second job is a second function.",
    },
  },
  create(context) {
    return {
      /** @param {any} node */
      TSDeclareFunction(node) {
        const name = node.id?.name;
        if (name !== undefined && hasImplementation(node, name)) {
          context.report({ node, messageId: "overload" });
        }
      },
      /** @param {any} node */
      "MethodDefinition[value.type='TSEmptyBodyFunctionExpression']"(node) {
        const name = keyName(node);
        const isOverload = node.parent.body.some(
          /** @param {any} member */
          (member) =>
            member.type === "MethodDefinition" &&
            member.value.type !== "TSEmptyBodyFunctionExpression" &&
            member.static === node.static &&
            keyName(member) === name,
        );
        if (name !== undefined && isOverload) {
          context.report({ node, messageId: "overload" });
        }
      },
    };
  },
};

/**
 * @param {any} node
 * @param {string} name
 */
function hasImplementation(node, name) {
  const statement = node.parent.type.startsWith("Export") ? node.parent : node;
  return statement.parent.body.some(
    /** @param {any} sibling */
    (sibling) => {
      const declaration = sibling.type.startsWith("Export")
        ? sibling.declaration
        : sibling;
      return (
        declaration?.type === "FunctionDeclaration" &&
        declaration.id?.name === name
      );
    },
  );
}

/** @param {any} member */
function keyName(member) {
  if (member.computed) return undefined;
  return member.key.name ?? member.key.value;
}
