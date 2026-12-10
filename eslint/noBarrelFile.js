import { baseNameOf, isDeclaredEntry } from "./fileNames.js";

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
function reExportSourcesOf(body) {
  if (body.length === 0) return undefined;
  const imported = new Map();
  for (const statement of body) {
    if (statement.type !== "ImportDeclaration") continue;
    for (const specifier of statement.specifiers) {
      imported.set(specifier.local.name, statement.source.value);
    }
  }
  const sources = [];
  for (const statement of body) {
    if (statement.type === "ImportDeclaration") continue;
    const forwarded = forwardedSourcesOf({ statement, imported });
    if (forwarded === undefined) return undefined;
    sources.push(...forwarded);
  }
  return sources.length === 0 ? undefined : sources;
}

function forwardedSourcesOf({ statement, imported }) {
  if (statement.type === "ExportAllDeclaration") {
    return [statement.source.value];
  }
  if (statement.type !== "ExportNamedDeclaration" || statement.declaration) {
    return undefined;
  }
  if (statement.source) return [statement.source.value];
  const sources = statement.specifiers.map(({ local }) =>
    imported.get(local.name),
  );
  return sources.includes(undefined) || sources.length === 0
    ? undefined
    : sources;
}

function isReassembly({ filename, sources }) {
  const subfolder = `./${baseNameOf(filename)}/`;
  return sources.every((source) => source.startsWith(subfolder));
}
