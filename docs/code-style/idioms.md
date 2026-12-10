# Idioms: reasoning and examples

Disclosed from [`docs/code-style.md`](../code-style.md), "Idioms". The rules are there, one line each; this file holds the examples and the why.

## One positional value or one object

A rule that switched to an object at three parameters, or two of one type, flipped its verdict as a function grew, so the next added parameter restructured every caller and the switch point needed a reviewer's judgment. Nothing, one value or one object needs no judgment and lint can check it; [ADR 0002](../adr/0002-a-function-takes-at-most-one-parameter-and-two-or-more-go-in-one-object.md) has the options weighed and the exemptions. A two-parameter function passed by name is wrapped at the call site, as `.sort((a, b) => compareRows({ a, b }))`.

## `for…of` over `forEach`

`forEach` was the default once, for its look. `for…of` replaced it for three reasons:
- **It waits.** `forEach(async …)` starts every callback and returns before any finishes, without an error. `for…of` with `await` runs them in order.
- **It keeps narrowing.** TypeScript keeps a narrowed variable narrowed in a loop body, but can lose the narrowing inside a callback.
- **One form covers every loop.** An early exit (`break`, `continue`, `return`) and destructured `Map` entries no longer need their own exceptions.

## Mutators return `this`

A mutator method returns `this` so calls chain: `fetchAndUpdateAll(): this { ...; return this; }`.

## No nested ternaries

A single ternary reads as one value pick; a nested one makes the reader track which branch each `:` closes. A ternary inside `${}` reads best on one line; otherwise it becomes a named local, so the template reads as text with names in it.

## State is a named flag, not a trick

A wrapper object or a compact operator makes the reader reconstruct what state it encodes; a named variable and an explicit `if` state it. `lazy` tracks "already computed" with `let ready = false` and `if (!ready) { value = make(); ready = true; }`. It doesn't use `made ??= { value: make() }`, which needs a box to tell "computed as `undefined`" from "not computed" and hides that reason. The flag version is a few lines longer, but a reader doesn't have to derive why it's shaped that way.
