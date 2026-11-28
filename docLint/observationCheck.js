// @ts-check
import { markdown } from "./markdown.js";

/** @typedef {import("../docLint.js").Report} Report */

export const observationCheck = {
  // Each bullet after the first `##` heading; the lead's bullets describe the index rather than record an observation.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    const lines = markdown.proseLines(text);
    const firstSection = markdown.firstSectionIndex(lines);
    if (firstSection === -1) return;
    for (const { line, content } of lines.slice(firstSection)) {
      const bullet = /^\s*[-*]\s+(.*)$/.exec(content)?.[1];
      if (bullet === undefined) continue;
      if (!/^(Observed|Documented):/.test(bullet)) {
        report(
          line,
          'observation line starts with neither "Observed:" nor "Documented:"',
        );
      }
      if (!/\b\d{4}-\d{2}-\d{2}\b/.test(bullet)) {
        report(line, "observation line has no YYYY-MM-DD date");
      }
      if (!/\]\([^)\s]+\)/.test(bullet.replace(/`[^`]*`/g, ""))) {
        report(line, "observation line links no evidence");
      }
    }
  },
};
