# Parameters are positional until a call would hide which argument is which

A function takes its parameters positionally, and takes one object instead when it has three or more, when two of them could be swapped and still compile, when one is a boolean, or when two are optional. Lint checks both directions: below that line, an inline object, or a named type that only carries one function's arguments, is unwrapped to positional, so each signature has one right shape. We chose this over at most one parameter, two or more in one object, because that rule named every parameter twice in each declaration and set the code apart from the libraries beside it, for little gain: under either rule a function reshapes its callers at some count, and a command makes that reshape one step in either direction.

Source: byronbroughten/byro-repo#1652

## Considered Options

- **At most one parameter, two or more in one object**, this ADR's earlier decision, dropped before any function was converted to it: rejected for the cost above.
- **One object for every function with a parameter**: rejected, since `rows({ table })` reads no better than `rows(table)`, and type predicates can't name a field of a destructured object.
- **An object only at three or more parameters**: rejected, since it lets `copy(source, target)` and `sync(table, true)` through, the two calls a reader most often misreads.
- **Required parameters positional, optional ones in a trailing options object**: rejected, since the split is a judgment lint can't check.
- **Objects allowed but not required below the line**: rejected, since two legal shapes make every new signature a choice, and agents choose differently.
- **An exemption for comparators**: rejected, since `(a, b) => number` hides which argument comes first and what the sign means; a key-based sort replaces most comparators.

## Consequences

- **"Could be swapped" means each parameter's type, without `undefined`, is assignable to the other's**; literal types aren't widened and `any` never counts, so a pair assignable one way only, such as `(colIndex: number, value: CellValue)`, passes lint.
- **A boolean parameter goes in an object even when it is the only one**, so its call names it; splitting the function stays the better fix when the boolean picks between two jobs.
- **Exempt**: a callback written as a call argument; a function typed by what receives it, whose shape the rule reports where that type is declared; a type predicate or assertion function; a boolean-returning function named `…Equal` or `…Equals` without `OrEqual`, since equality is symmetric; and, by a disable comment with its reason, a signature an outside package's type fixes or a function a runtime calls by name. Constructors follow the rule.
- **The reverse rule skips a parameter that isn't destructured**, since that is a whole value rather than a bag of arguments.
- **One command converts to an object and another back to positional**; each type-checks every package and reverts the whole conversion when any is red. The positional one refuses a caller passing anything but an object literal or a bare identifier, and a literal whose reordering would change the order its values are evaluated in.
- **Existing functions convert in one sweep in each direction**, rather than as diffs touch them, so no agent copies the old shape.
