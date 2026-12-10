// `for…in` belongs to the structural utilities; the utils package turns this off.
/** @type {import("eslint").Rule.RuleModule} */
export const noForIn = {
  meta: {
    type: "suggestion",
    messages: {
      noForIn:
        "`for…in` is only for the structural utilities in @byronbroughten/utils: loop over `Object.keys` or `Object.entries` with `for…of`.",
    },
  },
  create(context) {
    return {
      /** @param {import("estree").ForInStatement} node */
      ForInStatement(node) {
        context.report({ node, messageId: "noForIn" });
      },
    };
  },
};
