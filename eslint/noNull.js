// `undefined` is the one absent value; a package turns this off only for its files facing an outside API's JSON.
/** @type {import("eslint").Rule.RuleModule} */
export const noNull = {
  meta: {
    type: "suggestion",
    messages: {
      noNull:
        "`undefined` is the one absent value; `null` appears only where an outside API's types or JSON carry it.",
    },
  },
  create(context) {
    /** @param {import("estree").Node} node */
    function report(node) {
      context.report({ node, messageId: "noNull" });
    }
    return {
      "Literal[raw='null']": report,
      TSNullKeyword: report,
    };
  },
};
