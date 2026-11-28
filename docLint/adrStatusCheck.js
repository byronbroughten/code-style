// @ts-check
import { markdown } from "./markdown.js";
import { roots } from "./roots.js";

/** @typedef {import("../docLint.js").Report} Report */
/** @typedef {import("./markdown.js").ProseLine} ProseLine */

const adrStatus = {
  folder: "docs/adr/",
  // `NNNN` stands for an ADR's four digits.
  states: [
    "proposed",
    "accepted",
    "accepted, amended",
    "deprecated",
    "superseded by ADR-NNNN",
  ],
};

export const adrStatusCheck = {
  /**
   * @param {string} path
   * @returns {boolean}
   */
  isAdr(path) {
    return roots.inRoot(path).startsWith(adrStatus.folder);
  },

  // The lead check leaves front matter out, so holding the status to a bare state is what stops it growing there.
  /**
   * @param {string} text
   * @param {Report} report
   * @returns {void}
   */
  check(text, report) {
    const lines = markdown.frontMatterOf(text);
    for (const [index, { line, content }] of lines.entries()) {
      const opening = /^status\s*:(.*)$/.exec(content)?.[1];
      if (opening === undefined) continue;
      const status = yamlValueOf(opening, lines.slice(index + 1));
      if (isAdrState(status)) continue;
      report(
        line,
        `ADR status "${status}" isn't a state; use ${adrStateNames()}, and say what changed under ## Amendments`,
      );
    }
  },
};

// YAML runs a value on through indented lines, so the key's line alone would pass what grew below it.
/**
 * @param {string} opening
 * @param {ProseLine[]} below
 */
function yamlValueOf(opening, below) {
  const end = below.findIndex(({ content }) => /^\S/.test(content));
  return [opening, ...below.slice(0, end).map(({ content }) => content)]
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join(" ")
    .replace(/^(["'])(.*)\1$/, "$2");
}

/** @param {string} status */
function isAdrState(status) {
  return adrStatus.states.some((state) =>
    new RegExp(`^${state.replace("NNNN", "\\d{4}")}$`).test(status),
  );
}

function adrStateNames() {
  const names = adrStatus.states.map((state) => `"${state}"`);
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}
