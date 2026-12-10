import "./typescript6.js";

import eslint from "@eslint/js";
import { createNodeResolver, importX } from "eslint-plugin-import-x";
import perfectionist from "eslint-plugin-perfectionist";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

import { camelCaseFileName } from "./eslint/camelCaseFileName.js";
import { classFileName } from "./eslint/classFileName.js";
import { genericConstraint } from "./eslint/genericConstraint.js";
import { noBarrelFile } from "./eslint/noBarrelFile.js";
import { noChildProcessInTests } from "./eslint/noChildProcessInTests.js";
import { noCommentRun } from "./eslint/noCommentRun.js";
import { noCrossPackageImport } from "./eslint/noCrossPackageImport.js";
import { noForIn } from "./eslint/noForIn.js";
import { noNull } from "./eslint/noNull.js";
import { noOverload } from "./eslint/noOverload.js";
import { privateHelperUsesThis } from "./eslint/privateHelperUsesThis.js";
import { privateMemberUnderscore } from "./eslint/privateMemberUnderscore.js";
import { recordPropertyCasingOf } from "./eslint/recordPropertyCasing.js";
import { syntaxRuleOf } from "./eslint/syntaxRule.js";
import { testBesideSubject } from "./eslint/testBesideSubject.js";
import { testModuleIsolation } from "./eslint/testModuleIsolation.js";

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
// Outside APIs' flag names and the value-kind names, which aren't flags; never a name of our own.
const outsideBooleanNames = [
  "hidden",
  "bold",
  "italic",
  "strikethrough",
  "matchCase",
  "matchEntireCell",
  "searchByRegex",
  "includeFormulas",
  "allSheets",
  "requestingUserCanEdit",
  "treeshake",
  "boolean",
  "checkbox",
];
// typescript-eslint's types leave its plugin's rules off, though they're there at runtime.
const namingConventionRule = /** @type {import("eslint").ESLint.Plugin} */ (
  tseslint.plugin
).rules?.["naming-convention"];
// A rule of its own beside naming-convention, so a config replacing that rule's array for some files can't drop it. Object-literal properties are left out.
const booleanNaming = {
  selector: [
    "variable",
    "parameter",
    "classProperty",
    "parameterProperty",
    "accessor",
    "typeProperty",
  ],
  types: ["boolean"],
  format: ["camelCase"],
  leadingUnderscore: "allow",
  // Not the `prefix` option, which reads `isolate` as `is` + `olate`.
  custom: { regex: "^(is|has|can|should)[A-Z0-9]", match: true },
  filter: { regex: `^(${outsideBooleanNames.join("|")})$`, match: false },
};
// A package exempts its files mirroring an outside wire shape, which keep that API's spelling.
const recordPropertyNaming = {
  selector: ["objectLiteralProperty", "typeProperty"],
  format: ["camelCase"],
  leadingUnderscore: "allow",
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
// Vitest's call matchers and Jest's aliases for them, `.not` forms included.
const noCallAssertion = syntaxRuleOf({
  selector:
    "CallExpression > MemberExpression.callee > Identifier.property[name=/^(toHaveBeen|toBe)(Last|Nth)?Called|^(last|nth)CalledWith$/]",
  message:
    "A test asserts the outcome a caller can observe, a fake's end state included, not the calls it received (code-style.md, Tests). A call count stands only where the count is itself the contract: keep it behind an eslint-disable comment giving that reason.",
});
const noSetTimeoutInTests = syntaxRuleOf({
  selector:
    "CallExpression:matches([callee.name='setTimeout'], [callee.property.name='setTimeout'])",
  message:
    "A test never really waits: time goes through an injected clock or fake timers (code-style.md, Tests).",
});
// Interface method signatures and function types count, so a repo-owned interface's method converts with its implementations.
const functionForms = [
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSDeclareFunction",
  "TSEmptyBodyFunctionExpression",
  "TSMethodSignature",
  "TSFunctionType",
  "TSCallSignatureDeclaration",
  "TSConstructSignatureDeclaration",
  "TSConstructorType",
];
// A predicate can't name a field of a destructured object, so a type predicate or assertion function keeps its positional parameters.
const oneParameter = syntaxRuleOf({
  selector: `:matches(${functionForms.join(", ")})[params.length>1]:not(CallExpression > .arguments, NewExpression > .arguments, [returnType.typeAnnotation.type='TSTypePredicate'])`,
  message:
    "A function takes nothing, one positional value, or one object: two or more parameters go in one object (code-style.md, Idioms). Exempt: a callback written as a call argument, a type predicate or assertion function, a constructor taking props, and a signature an outside package's type fixes, by a disable comment with its reason.",
});
const networkMessage =
  "A test reaches no network and opens no real port (code-style.md, Tests).";
const networkModules = ["http", "https", "http2", "net", "tls", "dgram"];
const codeExtensions = [".ts", ".mts", ".js", ".mjs"];
const toolConfigs = [
  "eslint.config.mjs",
  "rollup.config.mjs",
  "vitest.config.ts",
  "vitest.config.test.ts",
];
// Tool configs sit outside every tsconfig; a pattern is relative to where ESLint runs, so `*/*/` reaches a workspace package's when a root lints it.
const defaultProjectFiles = [
  ...toolConfigs,
  ...toolConfigs.map((file) => `*/*/${file}`),
];
// A member takes the group of the most specific name it matches, so a `private` or `#` method or accessor is a helper and every other method, static or protected, is public; a property holding a function is a field.
const memberOrder = {
  type: "unsorted",
  // A moved member leaves the blank lines where they were, so the fix sets one at each group's edge.
  newlinesBetween: 1,
  newlinesInside: "ignore",
  customGroups: [
    {
      groupName: "static-init",
      selector: "method",
      modifiers: ["static"],
      elementNamePattern: "^init$",
    },
  ],
  groups: [
    "static-init",
    ["index-signature", "property", "accessor-property", "static-block"],
    "constructor",
    ["get-method", "set-method"],
    "method",
    ["private-method", "private-get-method", "private-set-method"],
  ],
};

export const eslintPreset = [
  { ignores: ["**/dist/**", "**/coverage/**"] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: defaultProjectFiles },
      },
    },
  },
  {
    plugins: {
      "import-x": importX,
      perfectionist,
      "simple-import-sort": simpleImportSort,
      unicorn,
      style: {
        rules: {
          "boolean-prefix": namingConventionRule,
          "camel-case-file-name": camelCaseFileName,
          "class-file-name": classFileName,
          "no-barrel-file": noBarrelFile,
          "no-call-assertion": noCallAssertion,
          "no-child-process-in-tests": noChildProcessInTests,
          "no-comment-run": noCommentRun,
          "no-cross-package-import": noCrossPackageImport,
          "no-for-in": noForIn,
          "generic-constraint": genericConstraint,
          "no-null": noNull,
          "one-parameter": oneParameter,
          "no-overload": noOverload,
          "no-set-timeout-in-tests": noSetTimeoutInTests,
          "private-helper-uses-this": privateHelperUsesThis,
          "private-member-underscore": privateMemberUnderscore,
          "record-property-casing":
            recordPropertyCasingOf(recordPropertyNaming),
          "test-beside-subject": testBesideSubject,
          // A config turns this on for its tests when their project runs without per-file isolation.
          "test-module-isolation": testModuleIsolation,
        },
      },
    },
    settings: {
      // Imports name their `.ts` suffix, so the plugin's own node resolver finds each file as written; the plugin follows only files with these extensions.
      "import-x/extensions": codeExtensions,
      "import-x/resolver-next": [
        createNodeResolver({ extensions: codeExtensions }),
      ],
    },
    rules: {
      "simple-import-sort/imports": "error",
      // The plugin's one rule turned on; it has no fix, so existing cycles wait in the suppressions file.
      "import-x/no-cycle": "error",
      "style/camel-case-file-name": "error",
      "style/class-file-name": "error",
      "style/no-barrel-file": "error",
      "style/no-comment-run": "error",
      "style/no-cross-package-import": "error",
      "style/no-for-in": "error",
      "style/no-null": "error",
      // A package turns it off for its files facing an outside wire shape, as it does no-null.
      "style/boolean-prefix": ["error", booleanNaming],
      // Off until each area's sweep converts its code: that area's config turns it on in a block of its own.
      "style/one-parameter": "off",
      // The three below have no fix, so existing violations wait in the suppressions file.
      "style/record-property-casing": "error",
      "style/generic-constraint": "error",
      "style/no-overload": "error",
      "style/private-helper-uses-this": "error",
      "style/private-member-underscore": "error",
      "no-nested-ternary": "error",
      // A guard returns rather than nests.
      "no-else-return": "error",
      "no-lonely-if": "error",
      "object-shorthand": "error",
      // No output parameters: written through counts as well as reassigned.
      "no-param-reassign": ["error", { props: true }],
      // The plugin's one rule turned on; its fix rewrites a call as `for…of`.
      "unicorn/no-array-for-each": "error",
      // The plugin's one rule turned on; its fix moves members between groups and keeps each group's own order.
      "perfectionist/sort-classes": ["error", memberOrder],
      // `no-empty`, from the recommended set, refuses an empty catch; this refuses a rethrow that drops the caught error.
      "preserve-caught-error": "error",
      // A switch over a union lists every member and has no `default`, so a new member fails lint at each switch.
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        {
          allowDefaultCaseForExhaustiveSwitch: false,
          considerDefaultExhaustiveForUnions: false,
          requireDefaultForNonUnion: false,
        },
      ],
      // `??` where `||` would swap a real `0`, `""` or `false` for a default.
      "@typescript-eslint/prefer-nullish-coalescing": "error",
      // A condition never tests a string or number for truthiness, so a cell's `""` or `0` isn't read as missing.
      "@typescript-eslint/strict-boolean-expressions": [
        "error",
        {
          allowString: false,
          allowNumber: false,
          allowNullableObject: true,
          allowNullableBoolean: true,
        },
      ],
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
    rules: {
      "style/no-child-process-in-tests": "error",
      // These three have no fix, so existing violations wait in the suppressions file.
      "style/no-call-assertion": "error",
      "style/no-set-timeout-in-tests": "error",
      "style/test-beside-subject": "error",
      // The typescript-eslint twin, so a config's own no-restricted-imports for its tests can't replace it.
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: networkModules
            .flatMap((name) => [name, `node:${name}`])
            .map((name) => ({ name, message: networkMessage })),
        },
      ],
      "style/generic-constraint": "off",
    },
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
