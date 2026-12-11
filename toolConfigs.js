// The tool configs a package keeps at its root, outside every tsconfig: type-aware lint gives them a default project, and a workspace's whole-program edits load them.
export const toolConfigs = [
  "eslint.config.mjs",
  "rollup.config.mjs",
  "vitest.config.ts",
  "vitest.config.test.ts",
];
