import { baseNameOf, isDeclaredEntry } from "./fileNames.js";

/** @typedef {import("estree").Program["body"]} ProgramBody */
/** @typedef {ProgramBody[number]} TopLevel */

// A barrel is a file whose every statement re-exports: `export … from`, or an import whose names an `export { … }` forwards.
/** @type {import("eslint").Rule.RuleModule} */
export const noBarrelFile = {
  meta: {
    type: "suggestion",
    messages: {
      noBarrelFile:
        "No barrel files: import each file by its own path. Only a package's declared public entries, and a file re-assembling its own same-named subfolder, re-export.",
    },
  },
  create(context) {
    return {
      /** @param {import("estree").Program} node */
      Program(node) {
        const sources = reExportSourcesOf(node.body);
        if (sources === undefined) return;
        const { filename } = context;
        if (isReassembly({ filename, sources }) || isDeclaredEntry(filename)) {
          return;
        }
        context.report({ node, messageId: "noBarrelFile" });
      },
    };
  },
};

// The specifiers a file re-exports from, or undefined when any statement does more than re-export.
/**
 * @param {ProgramBody} body
 * @returns {string[] | undefined}
 */
function reExportSourcesOf(body) {
  /** @type {Map<string, string>} */
  const imported = new Map();
  for (const statement of body) {
    if (statement.type !== "ImportDeclaration") continue;
    for (const specifier of statement.specifiers) {
      imported.set(specifier.local.name, String(statement.source.value));
    }
  }
  /** @type {string[]} */
  const sources = [];
  for (const statement of body) {
    if (statement.type === "ImportDeclaration") continue;
    const forwarded = forwardedSourcesOf({ statement, imported });
    if (forwarded === undefined) return undefined;
    sources.push(...forwarded);
  }
  return sources.length === 0 ? undefined : sources;
}

/**
 * @param {{ statement: TopLevel, imported: Map<string, string> }} reExport
 * @returns {string[] | undefined}
 */
function forwardedSourcesOf({ statement, imported }) {
  if (statement.type === "ExportAllDeclaration") {
    return [String(statement.source.value)];
  }
  if (statement.type !== "ExportNamedDeclaration" || statement.declaration) {
    return undefined;
  }
  if (statement.source) return [String(statement.source.value)];
  const sources = statement.specifiers.map(({ local }) =>
    local.type === "Identifier" ? imported.get(local.name) : undefined,
  );
  return sources.length === 0 ? undefined : definedOrUndefined(sources);
}

/**
 * @param {(string | undefined)[]} sources
 * @returns {string[] | undefined}
 */
function definedOrUndefined(sources) {
  const defined = sources.filter((source) => source !== undefined);
  return defined.length === sources.length ? defined : undefined;
}

/**
 * @param {{ filename: string, sources: string[] }} file
 * @returns {boolean}
 */
function isReassembly({ filename, sources }) {
  const subfolder = `./${baseNameOf(filename)}/`;
  return sources.every((source) => source.startsWith(subfolder));
}
