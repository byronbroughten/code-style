// @ts-check
import { posix } from "node:path";

const workspaceFolders = new Set(["config"]);

export const roots = {
  // The repo root, a workspace folder such as `config`, or the `packages/<name>` folder, that holds the doc.
  /**
   * @param {string} path
   * @returns {string}
   */
  docRoot(path) {
    const parts = path.split("/");
    const top = parts[0] ?? "";
    if (top === "packages" && parts.length > 2) {
      return parts.slice(0, 2).join("/");
    }
    return workspaceFolders.has(top) && parts.length > 1 ? top : "";
  },

  // `path` relative to its doc root.
  /**
   * @param {string} path
   * @returns {string}
   */
  inRoot(path) {
    const root = roots.docRoot(path);
    return root === "" ? path : path.slice(root.length + 1);
  },

  // The repo root is "", a workspace folder is its name and a package is `packages/<name>`, however the caller spells it; an untracked one is a typo, not a no-op.
  /**
   * @param {string} root
   * @param {Set<string>} trackedRoots
   * @returns {string}
   */
  normalizeRoot(root, trackedRoots) {
    const normal = posix.normalize(root).replace(/\/$/, "");
    if (normal === ".") return "";
    if (
      roots.packageRootOf(normal) !== normal &&
      !workspaceFolders.has(normal)
    ) {
      const folders = [...workspaceFolders].map((folder) => `"${folder}", `);
      throw new Error(
        `published must be ".", ${folders.join("")}or packages/<name>, not ${root}`,
      );
    }
    if (!trackedRoots.has(normal)) {
      throw new Error(`published package ${root} has no tracked files`);
    }
    return normal;
  },

  // The `packages/<name>` folder a path is in or is.
  /**
   * @param {string} path
   * @returns {string | undefined}
   */
  packageRootOf(path) {
    return /^packages\/[^/]+/.exec(path)?.[0];
  },

  // The workspace and `packages/<name>` folders that hold at least one tracked path.
  /**
   * @param {Set<string>} known
   * @returns {Set<string>}
   */
  rootsOf(known) {
    /** @type {Set<string>} */
    const found = new Set();
    for (const path of known) {
      const root = roots.docRoot(path);
      if (root !== "") found.add(root);
    }
    return found;
  },
};
