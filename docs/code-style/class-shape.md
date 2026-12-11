# Class shape

Style fragment. The one-line rules live in [`docs/code-style.md`](../code-style.md), "Class shape"; this file holds the reasoning and the worked examples.

Grep `^## ` for the rule you're applying and read that section; the collaborator-naming rule's reasoning is in [`naming.md`](./naming.md#a-collaborator-is-subjectrole), and the no-inheritance rule's in [ADR 0001](../adr/0001-no-class-inheritance-for-sharing-code-only-error-families-extend.md).

## Copies that change together are extracted by the second copy's diff

Two copies that must change together drift apart the first time someone edits one and misses the other, so the diff that writes the second copy extracts the shared piece and both call it. Copies that only look alike stay: they change for different reasons, and joining them would tie one to the other's next change. The test is whether a change to one would have to reach the other, not whether the text matches, and it needs no prediction about callers that don't exist yet.

Two shapes this covers:

- **A phrase that names the same thing in several messages or labels comes from one function**, so the wording can't drift between them: a `columnLabel(table, column)` used by every error and log line that names a column.
- **An option that combines other options is built from them**, not from copies of their bodies: `prepFetch`'s `"all"` case calls itself for `"headers"`, `"actions"` and `"data"`.

## Behaviour lives on the class that owns its data

A helper whose arguments are one collaborator and its state moves onto that collaborator, so the composition isn't re-inlined at every call site: `Report._finalizeRows(table, state)` became `Table.finalizeRows()`. A query taking a parameter its only caller already holds as its own state belongs on that caller's instance, and dropping the parameter turns it into a getter. Helpers that kept passing one value around become a small class holding that value, so their signatures stop threading it.

A helper that only renames or forwards a function goes, and its callers call that function: `Schema.config` wrapped the imported `configGet` with the same signature.

## Class member order

`static init()`, fields, the constructor, getters, public methods, then private helpers. One fixed order lets lint place a member, where an order by first use needed a reader to trace calls. Within the private helpers, one sits below the first method that calls it, so detail follows the step that needs it.

## A helper that never reads `this` is a module function

A private helper with zero references to `this` depends on nothing the instance holds, so it leaves the class: an unexported function below the class, with the moved functions ordered by their first use in the class. Every private helper left in the class body then depends on instance state, and a reader can tell the two kinds apart without reading each body. Keeping it unexported means the move doesn't widen the module's interface. A helper that reaches `this` only for a collaborator stays, because moving it out would mean passing the collaborator in.

An object bundle is named for its subject and written with method shorthand, so the names shorten and the group reads as one unit (`color.fromRgb`, `rows.index`).

## One class per file

A file named for a class holds only that class, so the file name tells a reader everything in it. There are no exceptions, custom `Error` subclasses included; `max-classes-per-file` enforces it. A helper type or free function that serves one class lives in that class's file.

## Split a class when its helpers fall into groups that share nothing

A method or line count says how big a class is, not whether it holds separate concerns; private helpers that fall into groups calling nothing in each other's group do. A count would also flip its verdict as the class grows by one more member, so a class just under it would be restructured by the next small diff. A run coordinator that grew into one class whose methods an agent had to grep by phase rather than read was split so each phase's helpers had a collaborator of their own. The class keeps its public methods as one-line delegations, so its callers don't change, and the subfolder named after it keeps the collaborators together.

## A split class layers its collaborators

With each collaborator building the ones below it, a call only goes down, so a reader follows it into a file below and never traces a loop back up. A method that sits in one group but calls into a group above moves down, to the lower group or to a small class of its own. Shared state is the plain container each collaborator takes, positionally in a function and in its props in a class, not a Base class: a Base gathered whatever two collaborators shared, nothing moved it back down, and every collaborator inherited all of it ([ADR 0001](../adr/0001-no-class-inheritance-for-sharing-code-only-error-families-extend.md)).

A getter back to the coordinator is the one upward reference allowed, for a coordinator that holds state of its own, since a circular import is safe while the coordinator only appears inside method bodies.

## A class's props are its identity

What a class holds as props is what it _is_ for its whole lifetime; a value that only one call cares about is an argument to the method that needs it. A ledger builder constructed from the spreadsheet alone, whose `build(occupancyRowIndex)` takes the occupancy per call, lets any caller holding a spreadsheet build a ledger, and two builds in a row stay independent. Holding the row index as an optional field set at the start of a build gives the class two lifetimes with nothing in the type separating them: before a build the field is unset and every step reading it fails, and after one it still names the previous occupancy.
