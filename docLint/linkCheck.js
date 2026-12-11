// @ts-check
import { linkReader } from "./linkReader.js";
import { markdown } from "./markdown.js";
import { roots } from "./roots.js";

/** @typedef {import("../docLint.js").Docs} Docs */
/** @typedef {import("../docLint.js").Report} Report */
/** @typedef {{ path: string, text: string, docs: Docs, known: Set<string>, trackedRoots: Set<string>, published: Set<string>, slugsOf: (path: string) => Set<string>, report: Report }} LinkContext */

export const linkCheck = {
  /**
   * @param {LinkContext} context
   * @returns {void}
   */
  check({ path, text, docs, known, trackedRoots, published, slugsOf, report }) {
    // A published package ships without the rest of the repo, so each checked doc in it must stand alone.
    const publishedIn = published.has(roots.docRoot(path))
      ? roots.docRoot(path)
      : undefined;
    const scope = publishedIn === "" ? "the repo" : publishedIn;
    for (const { line, target } of linkReader.linksIn(text)) {
      const hashAt = target.indexOf("#");
      const file = linkReader.fileOf(target);
      const anchor =
        hashAt === -1 ? null : decodeURIComponent(target.slice(hashAt + 1));
      const resolved =
        file === "" ? path : linkReader.resolveLink({ from: path, file });
      if (
        publishedIn !== undefined &&
        !isInside({ resolved, root: publishedIn })
      ) {
        report(
          line,
          `link ${target} leaves ${scope}; its published docs link only inside ${scope}`,
        );
      }
      if (isUntrackedPackagePath(resolved, trackedRoots)) continue;
      if (!known.has(resolved)) {
        report(line, `broken link ${target}: no file ${resolved}`);
        continue;
      }
      if (anchor === null || !(resolved in docs)) continue;
      if (!slugsOf(resolved).has(anchor)) {
        report(
          line,
          `broken anchor ${target}: no heading slugs to ${anchor} in ${resolved}`,
        );
      }
    }
  },

  // GitHub's slugger: lowercase, drop everything but letters, marks, numbers, spaces, `-` and `_`, then spaces to `-`.
  /**
   * @param {string} text
   * @returns {Set<string>}
   */
  headingSlugs(text) {
    /** @type {Set<string>} */
    const slugs = new Set();
    const seen = new Map();
    for (const { content } of markdown.proseLines(text)) {
      const heading = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(content);
      if (!heading) continue;
      const rendered = (heading[1] ?? "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[`*]/g, "");
      const base = rendered
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "")
        .replace(/ /g, "-");
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      slugs.add(count === 0 ? base : `${base}-${count}`);
    }
    return slugs;
  },
};

/**
 * @param {{ resolved: string, root: string }} paths
 */
function isInside({ resolved, root }) {
  if (root === "") return resolved !== ".." && !resolved.startsWith("../");
  return resolved.startsWith(`${root}/`);
}

// A checkout that lacks a package (the private root without its clones) can't say whether a path in it exists, so a link into it is external.
/**
 * @param {string} resolved
 * @param {Set<string>} trackedRoots
 */
function isUntrackedPackagePath(resolved, trackedRoots) {
  const root = roots.packageRootOf(resolved);
  return root !== undefined && !trackedRoots.has(root);
}
