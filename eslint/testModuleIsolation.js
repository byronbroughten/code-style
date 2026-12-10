// Without per-file isolation the test files in one worker share its module cache, so a config turns this on for its tests when its project runs with `isolate: false`.
/** @typedef {import("estree").CallExpression} CallExpression */
/** @typedef {import("estree").Node} Node */

const afterHooks = new Set(["afterEach", "afterAll"]);
// A describe body runs once, as the file loads, so what it makes is made at the module's top level.
const loadTimeCallers = new Set(["describe"]);
const tempDirMakers = new Set(["mkdtemp", "mkdtempSync"]);
// The vi calls that leave a mocked or reloaded module as the file found it, by what needs restoring: any one set, each call in the set (tests.md's "Module state" section).
const restoresOf = new Map([
  ["mock", [["resetAllMocks"], ["restoreAllMocks"], ["resetModules"]]],
  ["doMock", [["doUnmock", "resetModules"]]],
  ["resetModules", [["resetModules"]]],
]);

/** @type {import("eslint").Rule.RuleModule} */
export const testModuleIsolation = {
  meta: {
    type: "problem",
    messages: {
      unrestored:
        "Without per-file isolation, a test file leaves each module it mocks or reloads as it found it: call {{restores}} in an afterEach or afterAll hook (code-style.md, Tests).",
      staticReload:
        "After vi.resetModules(), a fresh module comes only from a dynamic `import()`; a static import keeps the copy loaded before the reset (code-style.md, Tests).",
      topLevelFixture:
        "Without per-file isolation, a temp directory is made once per test file in a beforeAll or beforeEach hook, not at the module's top level (code-style.md, Tests).",
    },
  },
  create(context) {
    /** @type {{ node: CallExpression, restores: string[][] }[]} */
    const restorableCalls = [];
    /** @type {{ node: CallExpression, scope: Node | undefined }[]} */
    const resetsBeforeReload = [];
    /** @type {{ start: number, scope: Node | undefined }[]} */
    const dynamicImports = [];
    const restoredBy = new Set();
    return {
      /** @param {import("estree").ImportExpression & import("eslint").Rule.NodeParentExtension} node */
      ImportExpression(node) {
        dynamicImports.push({
          start: startOf(node),
          scope: scopeOf(context.sourceCode.getAncestors(node)),
        });
      },
      /** @param {CallExpression & import("eslint").Rule.NodeParentExtension} node */
      CallExpression(node) {
        const ancestors = context.sourceCode.getAncestors(node);
        const callers = callersOf(ancestors);
        const viMethod = viMethodOf(node);
        if (viMethod !== undefined) {
          const restores = restoresOf.get(viMethod);
          if (callers.some((caller) => afterHooks.has(caller))) {
            restoredBy.add(viMethod);
          } else if (restores !== undefined) {
            restorableCalls.push({ node, restores });
            if (
              viMethod === "resetModules" &&
              !callers.includes("vi.hoisted")
            ) {
              resetsBeforeReload.push({ node, scope: scopeOf(ancestors) });
            }
          }
          return;
        }
        if (
          tempDirMakers.has(calleeNameOf(node)) &&
          isAtLoadTime({ ancestors, callers })
        ) {
          context.report({ node, messageId: "topLevelFixture" });
        }
      },
      "Program:exit"() {
        for (const { node, restores } of restorableCalls) {
          if (
            restores.some((set) => set.every((each) => restoredBy.has(each)))
          ) {
            continue;
          }
          context.report({
            node,
            messageId: "unrestored",
            data: {
              restores: restores
                .map((set) => set.map((each) => `vi.${each}()`).join(" and "))
                .join(" or "),
            },
          });
        }
        for (const { node, scope } of resetsBeforeReload) {
          const isReloaded = dynamicImports.some(
            (each) => each.scope === scope && each.start > startOf(node),
          );
          if (!isReloaded) context.report({ node, messageId: "staticReload" });
        }
      },
    };
  },
};

// The name of each call a function around the node is passed to, innermost first: `afterEach`, `it`, `vi.hoisted`.
/** @param {Node[]} ancestors */
function callersOf(ancestors) {
  const callers = [];
  for (const [index, node] of ancestors.entries()) {
    const parent = index > 0 ? ancestors[index - 1] : undefined;
    if (parent === undefined || !isFunction(node)) continue;
    callers.unshift(
      parent.type === "CallExpression" ? calleePathOf(parent.callee) : "",
    );
  }
  return callers;
}

// The innermost function around the node, or the program, where a reset must be followed by its reload.
/** @param {Node[]} ancestors */
function scopeOf(ancestors) {
  return ancestors.findLast(isFunction) ?? ancestors[0];
}

/** @param {Node} node */
function startOf(node) {
  return node.range?.[0] ?? 0;
}

/** @param {{ ancestors: Node[], callers: string[] }} place */
function isAtLoadTime({ ancestors, callers }) {
  if (ancestors.some((node) => node.type === "ClassBody")) return false;
  return callers.every((caller) => loadTimeCallers.has(caller));
}

/** @param {Node} node */
function isFunction(node) {
  return (
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionDeclaration"
  );
}

// `it.each(rows)` and `describe.skip` name their base call, so `it.each(rows)(name, fn)` reads as `it`.
/**
 * @param {Node} callee
 * @returns {string}
 */
function calleePathOf(callee) {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "CallExpression") return calleePathOf(callee.callee);
  if (callee.type !== "MemberExpression") return "";
  const base = calleePathOf(callee.object);
  if (base === "vi" && callee.property.type === "Identifier") {
    return `vi.${callee.property.name}`;
  }
  return base;
}

/** @param {CallExpression} node */
function viMethodOf(node) {
  const { callee } = node;
  if (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.object.name === "vi" &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return undefined;
}

/** @param {CallExpression} node */
function calleeNameOf(node) {
  const { callee } = node;
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return "";
}
