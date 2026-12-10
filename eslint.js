import "./typescript6.js";

import eslint from "@eslint/js";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

import { noChildProcessInTests } from "./eslint/noChildProcessInTests.js";
import { noCommentRun } from "./eslint/noCommentRun.js";
import { noCrossPackageImport } from "./eslint/noCrossPackageImport.js";
import { noForIn } from "./eslint/noForIn.js";
import { noNull } from "./eslint/noNull.js";
import { privateHelperUsesThis } from "./eslint/privateHelperUsesThis.js";
import { privateMemberUnderscore } from "./eslint/privateMemberUnderscore.js";

export const variableNaming = {
  selector: "variable",
  format: ["camelCase", "PascalCase"],
  leadingUnderscore: "allow",
  custom: { regex: "^[A-Z][A-Z0-9]+$", match: false },
};
// Generic params are two-letter domain abbreviations; the domain-free utilities keep bare T, K and V.
const typeParameterNaming = {
  selector: "typeParameter",
  format: null,
  custom: { regex: "^[A-Z]{2}$", match: true },
};
export const styleSyntax = [
  {
    selector: "TSEnumDeclaration",
    message:
      "A fixed set is an `as const` object or a union of string literals, not an enum.",
  },
  {
    selector: "ExportDefaultDeclaration",
    message: "Exports are named, so every import spells the name it wants.",
  },
];

export const eslintPreset = [
  { ignores: ["**/dist/**", "**/coverage/**"] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: {
      "simple-import-sort": simpleImportSort,
      unicorn,
      style: {
        rules: {
          "no-child-process-in-tests": noChildProcessInTests,
          "no-comment-run": noCommentRun,
          "no-cross-package-import": noCrossPackageImport,
          "no-for-in": noForIn,
          "no-null": noNull,
          "private-helper-uses-this": privateHelperUsesThis,
          "private-member-underscore": privateMemberUnderscore,
        },
      },
    },
    rules: {
      "simple-import-sort/imports": "error",
      "style/no-comment-run": "error",
      "style/no-cross-package-import": "error",
      "style/no-for-in": "error",
      "style/no-null": "error",
      "style/private-helper-uses-this": "error",
      "style/private-member-underscore": "error",
      "no-nested-ternary": "error",
      // The plugin's one rule turned on; its fix rewrites a call as `for…of`.
      "unicorn/no-array-for-each": "error",
      // `no-empty`, from the recommended set, refuses an empty catch; this refuses a rethrow that drops the caught error.
      "preserve-caught-error": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
      // A module's value and type imports share one line.
      "no-duplicate-imports": ["error", { allowSeparateTypeImports: false }],
      // No setting limits an unbraced body to an exit; multi-line is the nearest, so a one-line non-exiting body also passes.
      curly: ["error", "multi-line"],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-function-return-type": [
        "error",
        { allowExpressions: true },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
      "func-style": ["error", "declaration"],
      "prefer-template": "error",
      "no-restricted-syntax": ["error", ...styleSyntax],
      "max-classes-per-file": ["error", 1],
      // `_` marks a parameter kept for its signature; a rest sibling is dropped on purpose.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
      // Props bags chain as interfaces, so an empty one can name a tier.
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
      // Constants are camelCase too; methods stay free, so SHOUTING multi-row deletes pass.
      "@typescript-eslint/naming-convention": [
        "error",
        variableNaming,
        typeParameterNaming,
      ],
    },
  },
  // Tool configs are default exports by their tools' contract.
  {
    files: ["**/*.config.{mjs,ts}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...styleSyntax.filter(
          ({ selector }) => selector !== "ExportDefaultDeclaration",
        ),
      ],
    },
  },
  {
    files: ["**/*.test.{ts,js,mjs}"],
    rules: { "style/no-child-process-in-tests": "error" },
  },
  // Test helpers and plain-JS files are out of the return-type and function-style rules' scope (#153).
  {
    files: ["**/*.test.ts", "**/*.{js,mjs}"],
    rules: {
      "@typescript-eslint/explicit-function-return-type": "off",
      "func-style": "off",
    },
  },
];
