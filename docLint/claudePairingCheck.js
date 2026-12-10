// @ts-check
import { posix } from "node:path";

/** @typedef {import("../docLint.js").Docs} Docs */
/** @typedef {import("../docLint.js").Report} Report */

export const claudePairingCheck = {
  /**
   * @param {string} path
   * @param {Docs} docs
   * @param {Report} report
   * @returns {void}
   */
  check(path, docs, report) {
    const claude = posix.join(posix.dirname(path), "CLAUDE.md");
    const isImported = (docs[claude] ?? "")
      .split("\n")
      .some((line) => line.trim() === "@AGENTS.md");
    if (!isImported) {
      report(
        1,
        `no sibling CLAUDE.md importing it; add ${claude} containing @AGENTS.md`,
      );
    }
  },
};
