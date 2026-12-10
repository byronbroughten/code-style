// A test sits beside its subject: `<Subject>.test.ts` or `<Subject>.<aspect>.test.ts` names a sibling file, of any extension, so a config's `.mjs` and a script's `.sh` count.
import { existsSync, readdirSync } from "node:fs";
import { basename, dirname } from "node:path";

const testFile = /\.test\.(ts|js|mjs)$/;

/** @type {import("eslint").Rule.RuleModule} */
export const testBesideSubject = {
  meta: {
    type: "suggestion",
    messages: {
      noSubject:
        "A test sits beside what it tests: name it `<Subject>.test.ts` or `<Subject>.<aspect>.test.ts` after a sibling file, or move it beside {{subjects}}.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const name = basename(context.filename);
        if (!testFile.test(name)) return;
        const subjects = subjectsOf(name);
        if (hasSibling({ folder: dirname(context.filename), subjects })) return;
        context.report({
          node,
          loc: { line: 1, column: 0 },
          messageId: "noSubject",
          data: { subjects: subjects.join(" or ") },
        });
      },
    };
  },
};

/** @param {string} name */
function subjectsOf(name) {
  const stem = name.replace(testFile, "");
  const lastDot = stem.lastIndexOf(".");
  return lastDot > 0 ? [stem, stem.slice(0, lastDot)] : [stem];
}

/** @param {{ folder: string, subjects: string[] }} sibling */
function hasSibling({ folder, subjects }) {
  // A linted text with no folder on disk has nothing to check against.
  if (!existsSync(folder)) return true;
  return readdirSync(folder).some(
    (each) =>
      !testFile.test(each) &&
      subjects.some((subject) => each.startsWith(`${subject}.`)),
  );
}
