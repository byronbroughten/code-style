# Coding style

Distilled from the author's own refactors of AI-generated code, plus a survey of a codebase for consistent, repeated patterns. This file covers general TypeScript code _shape_; a project's own rules layer on it, and whether a code smell is fixed or kept, with its approved exceptions, is that project's call.

One line per rule. The reasoning and worked examples are one file away. Open a reasoning file only when you're changing the rule, or the rule's line doesn't decide your case.

## Rule tiers

Each rule is one top-level list item that opens with its tier in backticks, then `` `[integrity]` `` where it has the tag, then the bolded rule: `` - `Normative` `[integrity]` **Rule.** ``. A rule that covers a Fowler code smell ends with the smell's name in parentheses, such as "(Feature Envy)". The reasoning files hold no rule lines.

| Mark | Meaning |
| --- | --- |
| `Lint-backed` | Lint fails code that breaks the rule. |
| `Normative` | A reviewer fixes any code that breaks it; no lint checks it yet, or none can. |
| `Guidance` | The default the author follows; a break is raised only where it costs a reader. |
| `[integrity]` | The one tag, on a rule whose break can leave a wrong value or wrong data, not only harder code. |

## Reasoning files

| When | File |
| --- | --- |
| Placing a member, a helper or a class; a copy of code; props | [`docs/code-style/class-shape.md`](./code-style/class-shape.md) |
| Casing or naming a value, method, flag, getter or collaborator | [`docs/code-style/naming.md`](./code-style/naming.md) |
| A type-level choice, a `switch` over a union, a named type | [`docs/code-style/type-modeling.md`](./code-style/type-modeling.md) |
| A throw, a guard, a `catch`, a skip-and-log, `Val` | [`docs/code-style/error-handling.md`](./code-style/error-handling.md) |
| Writing or changing a test | [`docs/code-style/tests.md`](./code-style/tests.md) |
| A comment, commented-out code, or a file-level navigation block | [`docs/code-style/comments.md`](./code-style/comments.md) |
| A parameter list, a loop, a chaining mutator, a ternary, a named state flag | [`docs/code-style/idioms.md`](./code-style/idioms.md) |
| Imports, barrels, file names | [`docs/code-style/file-organization.md`](./code-style/file-organization.md) |

## Casing

- `Lint-backed` **A constant is camelCase**; an outside API's enum strings are values, not names, and keep its spelling.
- `Lint-backed` **A property of a record or schema we define is camelCase; one mirroring an outside wire shape keeps that API's spelling**, as a quoted key or in a file its package exempts.
- `Lint-backed` **A leading `_` marks exactly the private members.**
- `Lint-backed` **A boolean is a third-person statement starting with `is`, `has`, `can` or `should`**; an object-literal property and an outside API's name are exempt ([why](./code-style/naming.md#a-boolean-is-a-third-person-statement)).
- `Normative` **A boolean defaults to `false`.**
- `Guidance` **A name is idiomatic TypeScript and reads to someone new to the codebase**: a term from TS/JS's own vocabulary over a made-up adjective, never jargon named after the mechanism that sets it.
- `Guidance` **A container word (`data`, `entries`, `result`) is fine in a small scope; a value that travels further is named for the domain type it holds.**
- `Guidance` **A method name says only what its owner and return type don't.**
- `Guidance` **A function, variable or type whose name doesn't reveal what it does or holds → rename it**; when no honest name comes, the design is murky (Mysterious Name).

## Class shape

- `Normative` **Copies that must change together are extracted by the diff that writes the second copy; copies that only look alike stay** ([why](./code-style/class-shape.md#copies-that-change-together-are-extracted-by-the-second-copys-diff)) (Duplicated Code).
- `Normative` **`extends` is allowed only for `Error` families; shared state is one plain container with no methods, which a function takes positionally and a class in its props** ([ADR 0001](./adr/0001-no-class-inheritance-for-sharing-code-only-error-families-extend.md)) (Refused Bequest).
- `Normative` **Behaviour lives on the class that owns its data, and a slice with behaviour of its own is a small class owning that data**; a helper that only renames or forwards is deleted ([why](./code-style/class-shape.md#behaviour-lives-on-the-class-that-owns-its-data)) (Feature Envy, Middle Man).
- `Normative` **A class's props are what it is for its whole lifetime; a value one call needs is an argument to that call.**
- `Lint-backed` **Member order: `static init()`, fields, the constructor, getters, public methods, then private helpers.**
- `Guidance` **A private helper sits below the first method that calls it.**
- `Lint-backed` **A private helper that never reads `this` is an unexported module function below the class**; one that reads `this` only to reach a collaborator stays a method.
- `Guidance` **Helpers sharing a subject and passing nothing between them become one object bundle**, named for the subject.
- `Lint-backed` **An object literal uses shorthand: a method as `name() {}`, never a `function` property, and `{ name }` for a same-named value.**
- `Lint-backed` **One class per file, `Error` subclasses included.**
- `Normative` **Split a class into collaborators when its private helpers fall into groups that share nothing with each other**, never at a method or line count ([why](./code-style/class-shape.md#split-a-class-when-its-helpers-fall-into-groups-that-share-nothing)) (Divergent Change).
- `Normative` **A split class keeps its public methods as one-line delegations, and its collaborators go in a subfolder named after it.**
- `Normative` **Collaborators layer: each builds the ones below it, and a getter back to the coordinator is the one upward reference** ([why](./code-style/class-shape.md#a-split-class-layers-its-collaborators)).
- `Lint-backed` **No import cycles**, between collaborators or any other modules.
- `Guidance` **A collaborator is named `<Subject><Role>`, plus the tier word where the codebase has tiers**: the role is an agent noun, or a plain descriptive noun where no verb fits ([why](./code-style/naming.md#a-collaborator-is-subjectrole)).
- `Guidance` **A caller walking a long chain like `a.b().c().d()` it shouldn't depend on → hide the walk behind one method on the first object** (Message Chains).
- `Guidance` **One logical change that forces scattered edits across many files → gather what changes together into one module** (Shotgun Surgery).

## Getters

- `Guidance` **A no-argument, side-effect-free member is a getter unless it costs a round trip, a nested loop over a whole data set or a file read; a value fixed for the object's lifetime is a field** ([why](./code-style/naming.md#parens-mean-expensive)).

## Comments

- `Guidance` **Default to no comments**: a block that would need a comment saying _what_ it does becomes a small method whose name says it.
- `Guidance` **A comment is one line of "why not the obvious thing", and most code needs none**; a longer why goes in the doc that line links to, or isn't written.
- `Lint-backed` **No run of `//` lines after the file's first statement.**
- `Normative` **No multi-line block comment but a doc comment after the file's first statement.**
- `Normative` **A file-level navigation block above the exported class is at most 10 lines, and most files have none**; a project may hold the blocks to a list of files.
- `Normative` **A "why" comment carries over verbatim through a restructure.**
- `Guidance` **Delete commented-out code in a file you touch.**

## Errors

- `Normative` **Throw by default: a plain `throw new Error("specific message")`, and an `Error` subclass only where callers catch the category by type.**
- `Lint-backed` **A guard throws rather than nests: no `else` after a `return`, no lone `if` inside an `else`; an exhaustiveness check ends in a trailing `throw new Error(...)`**, in an `else` only where the branches before it don't return.
- `Lint-backed` **`try`/`catch` sits only at a boundary, to handle a specific expected failure or to add context and rethrow with `cause`; a caught error is never swallowed** ([why](./code-style/error-handling.md#catch-only-at-a-boundary)).
- `Normative` `[integrity]` **Skip-and-log only where one bad item mustn't block the rest, or for best-effort side work; the skip lands in the run's report and leaves no data wrong** ([why](./code-style/error-handling.md#throw-instead-of-skip-and-log)).
- `Normative` **`Val.assert(value, "label")` for a typed value that may be missing, and `Val.validate` or `Val.is` for untyped outside data**, from `@byronbroughten/utils`; code whose scripts run from source under plain node checks untyped JSON by hand, since it takes no dependency on a built package.
- `Lint-backed` **No non-null assertion `!`** ([why](./code-style/error-handling.md#valassert-over-)).

## Types

- `Lint-backed` **`type` for anything computed from other types; a plain object shape is an `interface`.**
- `Lint-backed` **Generic parameters are two-letter domain abbreviations**; bare `T`/`K`/`V`/`O` are only for domain-free utilities and tests.
- `Lint-backed` **A generic parameter carries an `extends` constraint**, outside domain-free utilities and tests.
- `Lint-backed` **`undefined` is the one "absent" value; `null` appears only where an outside API's types or JSON carry it.**
- `Normative` `[integrity]` **Parsed outside data is validated, never cast.**
- `Guidance` **Narrow a type until the empty case can't arise, rather than a branded-string fallback.**
- `Lint-backed` **A `switch` over a union is exhaustive, with no `default`** ([why](./code-style/type-modeling.md#a-switch-over-a-union-has-no-default)).
- `Guidance` **An optional parameter that switches a function to a second job means a second function.**
- `Lint-backed` **No overload loosens a constraint for one caller**: a function or method has one signature.
- `Normative` **Use the named type that already exists over an inline shape**, for a field, a return type or a parameter object.
- `Guidance` **A primitive or string standing in for a domain concept → give the concept its own small type** (Primitive Obsession).
- `Guidance` **The same few fields or parameters travelling together → bundle them into one type and pass that** (Data Clumps).
- `Guidance` **The same `switch` or `if` cascade on the same type recurring across sites → replace it with polymorphism, or one map both sites share** (Repeated Switches).

## Idioms

- `Lint-backed` **Parameters are positional; three or more, a swappable pair, a boolean or two optional parameters go in one object, and below that an object that only carries one function's arguments is unwrapped**; the exemptions are in [ADR 0002](./adr/0002-parameters-are-positional-until-a-call-would-hide-which-argument-is-which.md).
- `Lint-backed` **No `forEach`** ([why](./code-style/idioms.md#forof-over-foreach)).
- `Normative` **`map` only for a pure transform; a loop with side effects is `for…of`.**
- `Lint-backed` **`for…in` only in the structural utilities, `@byronbroughten/utils`.**
- `Guidance` **A mutator returns `this` for chaining.**
- `Lint-backed` **A helper returns what it produces; no output parameters**: a parameter is never reassigned or written through.
- `Lint-backed` **Standalone units are `function` declarations**; an arrow function is only an inline callback.
- `Lint-backed` **No nested ternaries**; every other ternary is allowed.
- `Guidance` **State is a named variable and an explicit `if`, not a wrapper object or a compact operator; `??=` fills in a default or caches a value that is never `undefined`, and a named flag tracks "computed yet?" for one that can be** ([why](./code-style/idioms.md#state-is-a-named-flag-not-a-trick)).
- `Lint-backed` `[integrity]` **`&&` or `||` yields a value only when every falsy value its left side can hold means absent**; where a `0`, `""` or `false` is real data, use `??`, `?.` or an explicit check.
- `Lint-backed` `[integrity]` **A condition tests only a boolean, a nullable boolean or a nullable object**; a fix that changes which values count as missing, such as a cell's `0` or `""`, gets a test pinning that case.

## Tests

- `Lint-backed` **A test sits beside what it tests: `<Subject>.test.ts` or `<Subject>.<aspect>.test.ts` names a sibling file.**
- `Normative` **A test file splits by subject when its top-level `describe` blocks share nothing but setup, and the shared setup moves to a sibling fixture module.**
- `Lint-backed` **A test asserts the outcome a caller can observe, a fake's end state included, not the calls it received**; a call count stands only where the count is itself the contract, behind a disable comment saying so ([why](./code-style/tests.md#outcomes-over-calls)).
- `Guidance` **A test needing a value on one side of a tunable default pins that setting in its fixture**; only a test of the default itself reads it ([why](./code-style/tests.md#a-test-pins-the-tunable-default-it-depends-on)).
- `Lint-backed` **Without per-file isolation, a test file leaves each module it mocks or reloads as it found it, reloads a module only by `vi.resetModules()` then a dynamic import, and never makes a temp directory at the module's top level** ([why](./code-style/tests.md#module-state-in-a-project-without-per-file-isolation)).
- `Normative` **Without per-file isolation, a test gets fresh module state only from a reset the module exposes for tests or that reload, and makes a temp directory or other fixture state once per test file, in a file-level hook, never once per module.**
- `Lint-backed` **A test starts a process only when that process is its subject.**
- `Guidance` **A fixture costing more than a few milliseconds is built once per file and copied or reset for each test.**
- `Guidance` **A run of the code under test costing more than a few milliseconds runs once per scenario, and each test asserts on that run's result.**
- `Lint-backed` **A test never really waits: time goes through an injected clock or fake timers.**
- `Lint-backed` **A test reaches no network and opens no real port.**

## Files

- `Lint-backed` **No barrel files: no file exists only to re-export others**, apart from a package's declared public entries.
- `Normative` **A file may re-assemble the pieces in its own same-named subfolder, taking each piece's export whole** ([why](./code-style/file-organization.md#re-assembling-a-subfolder-isnt-a-barrel)).
- `Lint-backed` **A class file is named for its exported class, in PascalCase.**
- `Normative` **A static-bundle file has a short PascalCase name; a fat bundle splits into a same-named subfolder.**
- `Lint-backed` **A data, config or entry-point file is camelCase.**
- `Normative` **A module whose helper groups share nothing splits into a same-named subfolder of camelCase files, each exporting camelCase bundles written with method shorthand.**
