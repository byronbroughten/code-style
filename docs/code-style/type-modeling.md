# Type modeling: reasoning and examples

Disclosed from [`docs/code-style.md`](../code-style.md), "Types". The rules are there, one line each; this file holds the why.

## `interface` or `type`

Unions, `keyof`, mapped types and utility types are `type`s. A plain object shape is an `interface`, which lint enforces, so props and state bags can chain through `extends`.

## Two-letter generic params with a constraint

Two letters, not one, even where one would be unambiguous: a lone `F` or `I` reads as a bare letter rather than an abbreviation. The `extends <DomainType>` constraint says what the parameter ranges over, so a reader needn't infer it from the uses. Bare `T`/`K`/`V`/`O` belong to domain-free utilities, which range over anything.

## Specificity over branded fallbacks

A fallback value that explains the empty case still lets the case arise, and every reader of the value has to handle it; a type narrowed until the case can't arise makes the compiler rule it out. A branded fallback string also stops working, without any error, in constraint position: the intersection that satisfies the parent's constraint collapses it back to `never`.

## A `switch` over a union has no `default`

A formatter once dispatched on a `switch` over the keys of an external `Request` type, whose every member is optional, ending in a `default` that printed raw JSON. Nothing tied the kinds the builders produced to the cases the switch handled: a new kind compiled and silently rendered as JSON. With the kinds named as a union on the producer side and no `default`, an exhaustive switch, or a lookup table typed as a mapped type over the union, makes a missing case fail `tsc`. Let the type, not the reader, carry the list of cases.

## Parsed outside data is validated

A cast tells the compiler what parsed JSON or a cell value holds without checking it, so a wrong shape travels on and fails far from its source, or doesn't fail and gets written back. Validating it where it enters turns the same mistake into an error at the boundary.

## Use the named type that already exists

A field, return type or parameter object that matches a named type uses it: `TableIdentity`, not `{ tableId: string; name: string }`.
