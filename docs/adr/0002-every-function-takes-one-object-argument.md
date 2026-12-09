# Every function takes one object argument

A function with one or more parameters takes them as one object; its type may be inline, and once named it stays named. A callback or implementation whose signature something outside fixes, and a constructor taking props, are exempt. We chose this over a rule that switched to an object at a parameter count, because adding one parameter then reshaped the signature and every call site, and over Go's required-positional-plus-options-object rule, because deciding which parameters are optional needs a reviewer, while one object argument is checked by lint and reads at every call site without opening the signature.

Source: byronbroughten/byro-repo#1652

## Considered Options

- **Destructure at three or more parameters, or two of one type**: rejected, since its verdict flips when a parameter is added.
- **Required parameters positional, optional ones in a trailing options object**: rejected, since the split is a judgment lint can't check.

## Consequences

- **A one-parameter call is wordier**: `rows({ table })` rather than `rows(table)`.
- **Existing functions convert when a change alters their signature**, by TypeScript's own refactor, rather than in one sweep; until then, lint's suppressions file holds them and blocks any new positional signature.
