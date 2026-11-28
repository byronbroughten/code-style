// @ts-check
/** @typedef {{ line: number, content: string }} ProseLine */

export const markdown = {
  // Lines outside fenced code blocks, numbered from 1.
  /**
   * @param {string} text
   * @returns {ProseLine[]}
   */
  proseLines(text) {
    /** @type {ProseLine[]} */
    const lines = [];
    /** @type {string | null} */
    let fence = null;
    for (const numbered of markdown.numberedLines(text)) {
      const opener = /^\s*(```|~~~)/.exec(numbered.content);
      if (opener) {
        if (fence === null) fence = opener[1] ?? null;
        else if (opener[1] === fence) fence = null;
        continue;
      }
      if (fence === null) lines.push(numbered);
    }
    return lines;
  },

  /**
   * @param {string} text
   * @returns {ProseLine[]}
   */
  numberedLines(text) {
    return text
      .split("\n")
      .map((content, index) => ({ line: index + 1, content }));
  },

  /**
   * @param {string} text
   * @returns {ProseLine[]}
   */
  frontMatterOf(text) {
    const lines = markdown.numberedLines(text).map(({ line, content }) => ({
      line,
      content: content.trimEnd(),
    }));
    if (lines[0]?.content !== "---") return [];
    const closing = lines.findIndex(
      ({ content }, index) => index > 0 && content === "---",
    );
    return lines.slice(0, closing + 1);
  },

  // The index of the first `##` heading among a doc's prose lines, or -1.
  /**
   * @param {ProseLine[]} lines
   * @returns {number}
   */
  firstSectionIndex(lines) {
    return lines.findIndex(({ content }) => /^##\s/.test(content));
  },
};
