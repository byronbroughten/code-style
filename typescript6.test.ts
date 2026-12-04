import "./typescript6.js";

import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);

describe("the TypeScript 6 hook", () => {
  it("resolves typescript-eslint's typescript to TypeScript 6, inside its peer range", () => {
    const fromTypescriptEslint = createRequire(
      require.resolve("@typescript-eslint/typescript-estree"),
    );
    const ts: { version: string } = fromTypescriptEslint("typescript");
    expect(ts.version).toMatch(/^6\.0\./);
  });

  it("resolves a typescript subpath to TypeScript 6's", () => {
    const { version }: { version: string } = require("typescript/package.json");
    expect(version).toMatch(/^6\.0\./);
  });
});
