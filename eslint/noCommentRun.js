// A comment is one line of why; the comments above a file's first token are its header, which may run longer.
/** @type {import("eslint").Rule.RuleModule} */
export const noCommentRun = {
  meta: {
    type: "suggestion",
    messages: {
      run: "A comment is one line; a longer why goes in the doc that line links to.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    return {
      Program(program) {
        const headerEnd =
          sourceCode.getFirstToken(program)?.range[0] ?? Infinity;
        const standalone = sourceCode
          .getAllComments()
          .filter(
            (comment) =>
              comment.type === "Line" &&
              (comment.range?.[0] ?? 0) >= headerEnd &&
              isAloneOnItsLine(sourceCode, comment),
          );
        for (const run of runsOf(standalone)) {
          context.report({ loc: run[0].loc ?? program.loc, messageId: "run" });
        }
      },
    };
  },
};

/**
 * @param {import("eslint").SourceCode} sourceCode
 * @param {import("estree").Comment} comment
 */
function isAloneOnItsLine(sourceCode, comment) {
  const line = comment.loc?.start.line ?? 0;
  const column = comment.loc?.start.column ?? 0;
  return sourceCode.lines[line - 1].slice(0, column).trim() === "";
}

/** @param {import("estree").Comment[]} comments */
function runsOf(comments) {
  /** @type {import("estree").Comment[][]} */
  const runs = [];
  /** @type {import("estree").Comment[]} */
  let run = [];
  for (const comment of comments) {
    const previous = run.at(-1);
    if (previous && lineOf(comment) !== lineOf(previous) + 1) {
      runs.push(run);
      run = [];
    }
    run.push(comment);
  }
  runs.push(run);
  return runs.filter((each) => each.length >= 2);
}

/** @param {import("estree").Comment} comment */
function lineOf(comment) {
  return comment.loc?.start.line ?? 0;
}
