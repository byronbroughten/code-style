// @ts-check
import { markdown } from "./markdown.js";

/** @typedef {import("../docLint.js").Report} Report */
/** @typedef {import("./markdown.js").ProseLine} ProseLine */

const ruleTier = {
  // A doc with this heading keys its tiers there and holds tiered rule lines; its reasoning files have none.
  heading: "## Rule tiers",
  // Sections of a tiered doc whose tables key or route, so hold no rule lines.
  untieredSections: new Set(["## Rule tiers", "## Reasoning files"]),
  tiers: ["Lint-backed", "Normative", "Guidance"],
  tag: "[integrity]",
};

export const ruleTierCheck = {
  /**
   * @param {string} text
   * @returns {boolean}
   */
  isTiered(text) {
    return markdown
      .proseLines(text)
      .some(({ content }) => content.trimEnd() === ruleTier.heading);
  },

  // A rule line is a top-level list item, or a table row past its header, and opens with its tier, then the tag where it has it, in backticks.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    for (const { line, content } of ruleLinesOf(text)) {
      const problem = markProblemOf(content);
      if (problem !== undefined) report(line, problem);
    }
  },
};

/** @param {string} text */
function ruleLinesOf(text) {
  /** @type {ProseLine[]} */
  const ruleLines = [];
  let section = "";
  let tableRow = 0;
  for (const prose of markdown.proseLines(text)) {
    const { content } = prose;
    if (/^##\s/.test(content)) section = content.trimEnd();
    tableRow = content.startsWith("|") ? tableRow + 1 : 0;
    if (ruleTier.untieredSections.has(section)) continue;
    // A table's first two rows are its header and separator.
    if (/^([-*+]|\d+\.)\s/.test(content) || tableRow > 2) {
      ruleLines.push(prose);
    }
  }
  return ruleLines;
}

/** @param {string} content */
function markProblemOf(content) {
  const marks = marksOf(content);
  const tiers = marks.filter((mark) => ruleTier.tiers.includes(mark));
  const unknown = marks.find(
    (mark) => !ruleTier.tiers.includes(mark) && mark !== ruleTier.tag,
  );
  if (unknown?.startsWith("[")) {
    return `rule line's "${unknown}" isn't a tag; "${ruleTier.tag}" is the only tag`;
  }
  if (unknown !== undefined) {
    return `rule line's "${unknown}" isn't a Rule tier; use ${tierNames()}`;
  }
  if (tiers.length === 0) {
    return `rule line has no Rule tier; open it with ${tierNames()} in backticks`;
  }
  if (tiers.length > 1) {
    const names = tiers.map((tier) => `"${tier}"`);
    return `rule line has ${tiers.length} Rule tiers, ${names.slice(0, -1).join(", ")} and ${names.at(-1)}; keep one`;
  }
  return undefined;
}

// The backticked marks the line opens with, after its list or table marker.
/** @param {string} content */
function marksOf(content) {
  const body = content.replace(/^(?:[-*+]|\d+\.|\|)\s*/, "");
  const opening = /^(?:`[^`]+`\s*)*/.exec(body)?.[0] ?? "";
  return [...opening.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
}

function tierNames() {
  const names = ruleTier.tiers.map((tier) => `"${tier}"`);
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}
