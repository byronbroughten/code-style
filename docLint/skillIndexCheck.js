// @ts-check
import { linkReader } from "./linkReader.js";

/** @typedef {import("../docLint.js").Docs} Docs */
/** @typedef {import("../docLint.js").Violation} Violation */

const skillIndex = {
  // The doc that must link every skill's SKILL.md, relative to its repo root.
  doc: "docs/agents/workflows.md",
  // A skill is a folder holding a SKILL.md under one of these roots; a symlinked skill is tracked only at its target.
  skillPattern: /^(?:\.claude|runner)\/skills\/([^/]+)\/SKILL\.md$/,
};

export const skillIndexCheck = {
  /**
   * @param {Docs} docs
   * @returns {Violation[]}
   */
  violations(docs) {
    const index = docs[skillIndex.doc];
    if (index === undefined) return [];
    const linked = new Set(
      linkReader.linksIn(index).map(({ target }) =>
        linkReader.resolveLink({
          from: skillIndex.doc,
          file: linkReader.fileOf(target),
        }),
      ),
    );
    return Object.keys(docs).flatMap((doc) => {
      const skill = skillIndex.skillPattern.exec(doc)?.[1];
      if (skill === undefined || linked.has(doc)) return [];
      return [
        {
          path: skillIndex.doc,
          line: 1,
          message: `skill ${skill} is not linked; place ${doc} in a Workflow stage or the out-of-scope list`,
        },
      ];
    });
  },
};
