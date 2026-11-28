// @ts-check
import { markdown } from "./markdown.js";

/** @typedef {import("../docLint.js").Report} Report */

const limits = {
  leadLines: 5,
  leadBytes: 800,
  unheadedDocBytes: 4 * 1024,
};

export const leadCheck = {
  // A read-by-heading doc's lead: the non-blank lines after its front matter and title and before its first `##` heading.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    const frontMatterLines = markdown.frontMatterOf(text).length;
    const lines = markdown
      .proseLines(text)
      .filter(({ line }) => line > frontMatterLines);
    const firstSection = markdown.firstSectionIndex(lines);
    if (firstSection === -1) {
      const bytes = byteLength(text);
      if (bytes > limits.unheadedDocBytes) {
        report(
          1,
          `doc is ${bytes} bytes with no ## heading; over ${limits.unheadedDocBytes} bytes, give it a short lead and ## headings so it can be read by section`,
        );
      }
      return;
    }
    const lead = lines
      .slice(0, firstSection)
      .filter(({ content }) => content.trim() !== "" && !/^#\s/.test(content));
    const leadLine = lead[0]?.line ?? 1;
    if (lead.length > limits.leadLines) {
      report(
        leadLine,
        `lead is ${lead.length} lines before the first ## heading; keep it to ${limits.leadLines} and move the rest under a heading`,
      );
      return;
    }
    const bytes = byteLength(lead.map(({ content }) => content).join("\n"));
    if (bytes > limits.leadBytes) {
      report(
        leadLine,
        `lead is ${bytes} bytes before the first ## heading; keep it to ${limits.leadBytes} and move the rest under a heading`,
      );
    }
  },
};

/** @param {string} text */
function byteLength(text) {
  return new TextEncoder().encode(text).length;
}
