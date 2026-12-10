// The file-name facts the barrel and file-name rules share.
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

// A file's base name is its name up to the first dot, so `Foo.test.ts` and `eslint.config.mjs` give `Foo` and `eslint`.
/**
 * @param {string} filename
 * @returns {string}
 */
export function baseNameOf(filename) {
  return basename(filename).split(".")[0] ?? "";
}

/**
 * @param {string} filename
 * @returns {boolean}
 */
export function isTestFile(filename) {
  return basename(filename).split(".").includes("test");
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export function isCamelCase(name) {
  return /^[a-z][a-zA-Z0-9]*$/.test(name);
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export function isPascalCase(name) {
  return /^[A-Z][a-zA-Z0-9]*$/.test(name);
}

// The files a package's manifest declares as its public entries: every path in `main` and `exports`, conditions included.
/**
 * @param {string} filename
 * @returns {boolean}
 */
export function isDeclaredEntry(filename) {
  const manifestPath = manifestAbove(filename);
  if (manifestPath === undefined) return false;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const root = dirname(manifestPath);
  return entryPathsOf([manifest.main, manifest.exports]).some(
    (path) => resolve(root, path) === resolve(filename),
  );
}

/**
 * @param {string} filename
 * @returns {string | undefined}
 */
function manifestAbove(filename) {
  for (let folder = dirname(resolve(filename)); ; folder = dirname(folder)) {
    const manifest = join(folder, "package.json");
    if (existsSync(manifest)) return manifest;
    if (dirname(folder) === folder) return undefined;
  }
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function entryPathsOf(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(entryPathsOf);
  return value instanceof Object
    ? Object.values(value).flatMap(entryPathsOf)
    : [];
}
