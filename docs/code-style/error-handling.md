# Error handling: reasoning and examples

Disclosed from [`docs/code-style.md`](../code-style.md), "Errors". The rules are there, one line each; this file holds the why.

## Catch only at a boundary

A `catch` away from a boundary hides a failure from the code that could report it. At a boundary, such as an entry point whose failure has to reach a user as a run status rather than kill the trigger, a `catch` handles a specific failure it expects. Anywhere else a `catch` only adds context, and rethrows with `cause` so the original stack survives. A `catch` that drops the error leaves the run looking successful with its work half done.

## Throw instead of skip-and-log

Throwing is the default because a skip buries a real failure in a log line nobody reads. A skip earns its place in two cases: one bad item mustn't block the rest, as one malformed row in an import of thousands, or the work is a best-effort side job, as refreshing a cache. Either way the skip lands in the run's report, where the operator sees it, and it leaves no data wrong: a skipped row is left as it was, never half-written.

Before skipping, trace whether the condition can arise at all. `Table.columnEntries()` skipped rows missing `header`, `valueName` or a resolvable `tableId`, but earlier steps already corrected or pruned exactly those rows, so a row still failing a check meant the sync hadn't completed, and it now throws.

## `Val.assert` over `!`

`!` works only at compile time: it silences the type-checker but checks nothing at runtime, so a real `null` or `undefined` crashes later, further from the actual mistake. `Val.assert(value, "label")` checks at runtime and throws immediately with a labeled message. Lint rejects `!` everywhere, including right after an `if (...) throw` that already proved the value present: `Val.assert` there costs one redundant check and keeps the rule free of exceptions. Untyped data from outside, such as cell values or parsed JSON, goes through `Val.validate` or `Val.is`, which check its shape rather than only its presence.
