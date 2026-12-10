// Domain-free utilities and tests keep a bare parameter; the utils package and the preset's test block turn this off.
/** @type {import("eslint").Rule.RuleModule} */
export const genericConstraint = {
  meta: {
    type: "suggestion",
    messages: {
      unconstrained:
        "A generic parameter carries an `extends` constraint; only the domain-free utilities and tests keep a bare one.",
    },
  },
  create(context) {
    return {
      // An `infer` names what it finds, so it has nothing to constrain.
      /** @param {any} node */
      "TSTypeParameter:not(TSInferType > TSTypeParameter)"(node) {
        if (node.constraint === undefined) {
          context.report({ node, messageId: "unconstrained" });
        }
      },
    };
  },
};
