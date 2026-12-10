// typescript-eslint's naming-convention bound to one entry, under an id of its own so its suppressed violations don't share naming-convention's.
import tseslint from "typescript-eslint";

// The plugin's flat-config type leaves out its rule list.
/** @type {import("eslint").Rule.RuleModule} */
const namingConvention = /** @type {any} */ (tseslint.plugin).rules[
  "naming-convention"
];

/**
 * A quoted key is a wire key, and a shorthand property takes the name variableNaming already checked, so neither is reported.
 * @param {object} entry
 * @returns {import("eslint").Rule.RuleModule}
 */
export function recordPropertyCasingOf(entry) {
  return {
    meta: {
      type: "suggestion",
      messages: namingConvention.meta?.messages,
      schema: [],
    },
    create(context) {
      const boundContext = Object.create(context, {
        options: { value: [entry] },
        report: { value: reportUnlessWireKey },
      });
      /** @param {any} descriptor */
      function reportUnlessWireKey(descriptor) {
        const key = descriptor.node;
        if (key.type === "Literal" || key.parent?.shorthand === true) return;
        context.report(descriptor);
      }
      return namingConvention.create(boundContext);
    },
  };
}
