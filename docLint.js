// @ts-check
// Checks a repo's agent-facing docs' links, size limits, ADR statuses, observation lines, rule tiers and skill index; a doc map in, violations out. lintDocs.js runs it on the repo it is invoked in.
import { posix } from "node:path";

import { adrStatusCheck } from "./docLint/adrStatusCheck.js";
import { claudePairingCheck } from "./docLint/claudePairingCheck.js";
import { leadCheck } from "./docLint/leadCheck.js";
import { lineCitationCheck } from "./docLint/lineCitationCheck.js";
import { linkCheck } from "./docLint/linkCheck.js";
import { observationCheck } from "./docLint/observationCheck.js";
import { readmeLinkCheck } from "./docLint/readmeLinkCheck.js";
import { roots } from "./docLint/roots.js";
import { ruleTierCheck } from "./docLint/ruleTierCheck.js";
import { skillIndexCheck } from "./docLint/skillIndexCheck.js";

const linkedFileNames = {
  atRoot: new Set(["AGENTS.md", "CLAUDE.md", "GLOSSARY.md", "README.md"]),
  anywhere: new Set(["AGENTS.md", "CLAUDE.md", "SKILL.md"]),
};
// Records that cite lines at a fixed commit on purpose, relative to their doc root.
const recordPrefixes = [
  "writing/agent-drafts/",
  "inbox/changes.md",
  "inbox/proposals.md",
];
// Docs whose every line under a `##` heading records one tagged, dated, linked observation, relative to their repo root.
const observationIndexes = new Set([
  "docs/agents/codebase-priorities/estimates.md",
  "docs/claude-code-behaviour.md",
  "docs/git-behaviour.md",
  "docs/google-docs-behaviour.md",
  "docs/sheets-behaviour.md",
]);

/** @typedef {Record<string, string>} Docs */
/** @typedef {{ path: string, line: number, message: string }} Violation */
/** @typedef {(line: number, message: string) => void} Report */

/**
 * `docs` maps every markdown path to its contents; `paths` lists the other repo files and folders a link may name.
 * @param {{ docs: Docs, paths?: string[], published?: string[] }} args
 * @returns {Violation[]}
 */
export function checkDocs({ docs, paths = [], published = [] }) {
  const known = new Set([...Object.keys(docs), ...paths]);
  const trackedRoots = roots.rootsOf(known);
  const publishedRoots = new Set(
    published.map((root) => roots.normalizeRoot(root, trackedRoots)),
  );
  const slugs = new Map();
  /** @param {string} path */
  function slugsOf(path) {
    if (!slugs.has(path)) {
      slugs.set(path, linkCheck.headingSlugs(docs[path] ?? ""));
    }
    return slugs.get(path) ?? new Set();
  }
  /** @type {Violation[]} */
  const violations = [];
  for (const [path, text] of Object.entries(docs)) {
    /** @type {Report} */
    function report(line, message) {
      violations.push({ path, line, message });
    }
    if (isLinkChecked(path)) {
      linkCheck.check({
        path,
        text,
        docs,
        known,
        trackedRoots,
        published: publishedRoots,
        slugsOf,
        report,
      });
    }
    if (!isRecord(path)) {
      lineCitationCheck.check(text, report);
      if (posix.basename(path) !== "README.md") {
        readmeLinkCheck.check(text, report);
      }
    }
    if (isDocsFolderFile(path)) leadCheck.check(text, report);
    if (adrStatusCheck.isAdr(path)) adrStatusCheck.check(text, report);
    if (observationIndexes.has(path)) observationCheck.check(text, report);
    if (ruleTierCheck.isTiered(text)) ruleTierCheck.check(text, report);
    if (posix.basename(path) === "AGENTS.md" && path !== "AGENTS.md") {
      claudePairingCheck.check({ path, docs, report });
    }
  }
  violations.push(...skillIndexCheck.violations(docs));
  return violations;
}

/** @param {string} path */
function isDocsFolderFile(path) {
  return roots.inRoot(path).startsWith("docs/");
}

/** @param {string} path */
function isRecord(path) {
  const local = roots.inRoot(path);
  return recordPrefixes.some((prefix) => local.startsWith(prefix));
}

/** @param {string} path */
function isLinkChecked(path) {
  const name = posix.basename(path);
  const local = roots.inRoot(path);
  if (!local.includes("/")) return linkedFileNames.atRoot.has(local);
  return isDocsFolderFile(path) || linkedFileNames.anywhere.has(name);
}
