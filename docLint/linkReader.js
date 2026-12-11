// @ts-check
import { posix } from "node:path";

import { markdown } from "./markdown.js";

/** @typedef {{ line: number, target: string }} Link */

export const linkReader = {
  /**
   * @param {string} text
   * @returns {Link[]}
   */
  linksIn(text) {
    /** @type {Link[]} */
    const links = [];
    for (const { line, content } of markdown.proseLines(text)) {
      const bare = content.replace(/`[^`]*`/g, "");
      for (const match of bare.matchAll(
        /\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g,
      )) {
        links.push({ line, target: match[1] ?? "" });
      }
      const reference = /^\s*\[[^\]]+\]:\s*(\S+)/.exec(bare);
      if (reference) links.push({ line, target: reference[1] ?? "" });
    }
    return links.filter(({ target }) => !/^[a-z][a-z0-9+.-]*:/i.test(target));
  },

  // A link target's file part, before any `#anchor`, decoded.
  /**
   * @param {string} target
   * @returns {string}
   */
  fileOf(target) {
    const hashAt = target.indexOf("#");
    return decodeURIComponent(hashAt === -1 ? target : target.slice(0, hashAt));
  },

  /**
   * @param {{ from: string, file: string }} link
   * @returns {string}
   */
  resolveLink({ from, file }) {
    const joined = file.startsWith("/")
      ? file.slice(1)
      : posix.join(posix.dirname(from), file);
    return posix.normalize(joined).replace(/\/$/, "");
  },
};
