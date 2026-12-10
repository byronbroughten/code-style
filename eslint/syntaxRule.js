// A check that only selects syntax, given a rule id of its own rather than a place in `no-restricted-syntax`'s shared list, so its suppressions grow only when it lands.
/**
 * @param {{ selector: string, message: string }} check
 * @returns {import("eslint").Rule.RuleModule}
 */
export function syntaxRuleOf({ selector, message }) {
  return {
    meta: { type: "suggestion", messages: { matched: message } },
    create(context) {
      return {
        /** @param {import("estree").Node} node */
        [selector](node) {
          context.report({ node, messageId: "matched" });
        },
      };
    },
  };
}
