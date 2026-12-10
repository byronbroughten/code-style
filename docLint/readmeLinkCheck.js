// @ts-check
import { posix } from "node:path";

import { linkReader } from "./linkReader.js";

/** @typedef {import("../docLint.js").Report} Report */

export const readmeLinkCheck = {
  // The wording alone didn't keep agent facts out of READMEs, so a non-README doc can't send an agent to one.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    for (const { line, target } of linkReader.linksIn(text)) {
      if (posix.basename(linkReader.fileOf(target)) === "README.md") {
        report(line, "A README is for humans; link the fact's home instead.");
      }
    }
  },
};
