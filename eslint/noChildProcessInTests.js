// A test starts a process only when that process is its subject; the preset turns this on for test files, and a config turns it off for each one on its allowlist.
/** @typedef {import("estree").ImportDeclaration | import("estree").ExportNamedDeclaration | import("estree").ExportAllDeclaration | import("estree").ImportExpression} ModuleReference */

const childProcessModules = new Set(["child_process", "node:child_process"]);

/** @type {import("eslint").Rule.RuleModule} */
export const noChildProcessInTests = {
  meta: {
    type: "suggestion",
    messages: {
      childProcess:
        "A test starts a process only when that process is its subject: put this file on its config's allowlist with the reason, or test without {{source}}.",
    },
  },
  create(context) {
    /** @param {import("estree").Node | null | undefined} source */
    function check(source) {
      if (source?.type !== "Literal" || typeof source.value !== "string") {
        return;
      }
      if (!childProcessModules.has(source.value)) return;
      context.report({
        node: source,
        messageId: "childProcess",
        data: { source: source.value },
      });
    }
    /** @param {ModuleReference} node */
    function checkReference(node) {
      check(node.source);
    }
    return {
      ImportDeclaration: checkReference,
      ExportNamedDeclaration: checkReference,
      ExportAllDeclaration: checkReference,
      ImportExpression: checkReference,
      /** @param {import("estree").CallExpression} node */
      CallExpression(node) {
        const { callee } = node;
        if (callee.type === "Identifier" && callee.name === "require") {
          const [first] = node.arguments;
          if (first?.type !== "SpreadElement") check(first);
        }
      },
    };
  },
};
