// @ts-check
import { markdown } from "./markdown.js";

/** @typedef {import("../docLint.js").Report} Report */

export const lineCitationCheck = {
  // A line number drifts with every edit above it; a heading anchor is checked by checkLinks.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    markdown.proseLines(text).forEach(({ line, content }) => {
      Array.from(content.matchAll(/[\w./-]+\.md:\d+/g)).forEach(
        ([citation]) => {
          report(
            line,
            `line-number citation ${citation}; cite a heading anchor, since a line number drifts`,
          );
        },
      );
    });
  },
};
