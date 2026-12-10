# Comments: reasoning and examples

Disclosed from [`docs/code-style.md`](../code-style.md), "Comments". The rules are there, one line each; this file holds the examples and the why.

## Pull a "what" comment into a named method

A block that would need a comment saying _what_ it does becomes a small private method whose name says it. `Importer._updateAll` split into `_deleteStaleRows`, `_appendMissingRows` and `_updateComputedValues`, and the call site now reads as the list of steps.

## A comment explains a "why not the obvious thing"

A comment sits trailing or immediately above its line and never restates the line. `action: "boolean", // Should perhaps be "boolean" | "string"` is the shape: it tells the reader why the obvious value isn't there. A why that doesn't fit on one short line goes in a doc the comment links to: an ADR, or the reasoning file of the rule it follows. Otherwise it isn't written. An agent editing the code reads the file and the docs it links, but rarely the history, so a why kept only in a commit message never reaches it. The one line holds back the paragraph comments agents tend to write, and a run of `//` lines is the shape lint can catch.

## File-level navigation blocks

A navigation block sits immediately above the exported class, stating the file's job and where neighbouring work lives, so an agent opens the right sibling instead of the whole folder. Ten lines is the cap, not a target: most files need none, and a project that keeps a list of the files allowed one holds new blocks to the exception.

## Keep "why" comments across a refactor

A comment explaining a non-obvious invariant, such as why two tables must be written in one transaction, carries over verbatim across a restructure: it documents the invariant, not the code shape around it.

## Delete commented-out code

Commented-out code is a second copy of code that no longer runs, and a reader can't tell whether it is a breadcrumb or cruft. The history keeps it, so a file you touch loses it.
