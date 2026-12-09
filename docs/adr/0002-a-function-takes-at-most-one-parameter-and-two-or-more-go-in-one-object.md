# A function takes at most one parameter; two or more go in one object

A function takes nothing, one positional value, or one object; its object type may be inline, and once named it stays named. We chose this over one object for every function, because a lone parameter gains nothing from braces, matches every library's idiom, and keeps type guards and point-free callbacks working; and over a rule that switched to an object at three parameters or two of one type, because that switch needed a reviewer's judgment and halted runs, while this one is checked by lint and the conversion is one command.

Source: byronbroughten/byro-repo#1652

## Considered Options

- **One object for every function with a parameter**: rejected, since `rows({ table })` reads no better than `rows(table)`, agents default to the positional idiom, and type predicates can't name a field of a destructured object.
- **Destructure at three or more parameters, or two of one type**: rejected, since deciding when needed a reviewer.
- **Required parameters positional, optional ones in a trailing options object**: rejected, since the split is a judgment lint can't check.

## Consequences

- **Adding a second parameter reshapes the signature and its callers**, done by the repo's conversion command, which converts one way only: a one-field object stays as it is.
- **Exempt**: a callback written as a call argument, a type predicate or assertion function, a constructor taking props, and a signature an outside package's type fixes, by a disable comment with its reason. A repo-owned interface converts with its implementations.
- **A two-parameter function passed by name is wrapped at the call site**, as `.sort((a, b) => compareRows({ a, b }))`.
- **Existing functions convert in one codemod sweep** rather than as diffs touch them, so no agent copies the old shape.
