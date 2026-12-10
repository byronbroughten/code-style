# Naming

Style fragment. The one-line rules live in [`docs/code-style.md`](../code-style.md), "Casing", "Class shape" and "Getters"; this file holds the reasoning and the worked examples.

Grep `^## ` for the rule you're applying and read that section.

## Constants are camelCase

SCREAMING constants spent the shout on values that need no warning, so the name of a destructive bulk delete stopped standing out; camelCase leaves the shout to that one method. An external API's enum strings (`"CUSTOM_FORMULA"`, `"NUMBER_EQ"`) are values, not names, and keep the API's spelling. `@typescript-eslint/naming-convention` holds variables to camelCase or PascalCase and rejects an all-caps word, and leaves method names free so a deliberately shouted method still passes.

## Our own properties are camelCase

Types for an outside system's payloads, such as a model's token counts (`input_tokens`) or GitHub's API (`sub_issues_summary`), copy names another system chose, so they keep them. A record that is our own contract is camelCase even when a sketch spelled it otherwise: one that first landed as `closing_comment` had every reader mapping its fields back to camelCase until it was renamed.

## The `_` prefix marks a private member

A leading `_` and the `private` keyword say the same thing, so each private member carries both and no public member carries `_`. An older reading let `_` also mark a public step a coordinating class must call; that left a reader unable to tell from the name whether a member was callable from outside, and a lint can check the exact match.

## A boolean is a third-person statement

A boolean states something about its subject, starting with one of four prefixes, `is`, `has`, `can` or `should`: `isFormula`, `hasIdColumn`, `shouldRetainSelection`. A bare adjective (`active`) reads as a value rather than a question, and a closed prefix list is something lint can check. The list is closed at four so a name never turns on which of several near-synonyms its author reached for: `needsFetch` is `shouldFetch`. The prefix ends at a capital, so `isolate` doesn't pass as `is` + `olate`.

An object-literal property is exempt, since its key is usually spelled by whatever reads the literal: a Vitest config's `isolate`, a Sheets request's `hidden`. An interface or type property is not: the endpoint options were the bare directives `retainSelection` and `runOnUncheck` until they became `shouldRetainSelection` and `shouldRunOnUncheck`.

An outside wire shape keeps its spelling. A file whose job is mirroring one, such as the files facing the Sheets JSON, is exempt in its package's lint config, as it is from `no-null`; an outside name used in our own files goes on the allow-list beside the rule in the code-style preset instead. The allow-list holds only outside names: a name of our own is renamed rather than exempted, even when stored content uses it, and stored content older than the rename is not migrated.

A destructured binding is checked like any other variable. It takes its property's name, so renaming the property renames the binding, and a reader can't tell a destructured flag from a declared one.

The check is its own rule, `style/boolean-prefix`, rather than an entry in `@typescript-eslint/naming-convention`'s array, since a config that replaces that array for some files, as test files' bare `T` does, would drop the check there.

A flag defaults to `false`, so its absence means the ordinary behaviour and it appears only where it's doing something.

## A name is idiomatic and reads to a newcomer

Prefer a term from TS/JS's own vocabulary over a made-up adjective: `PureValue` named the `string | number | boolean` family after a vague "pure", and became `PrimitiveValue`, the language's own word. A flag named after the mechanism that sets it becomes jargon at every call site that isn't that mechanism: a row held even though it looks empty is `isReserved`, not `claimed`.

## Container words follow scope

A container word (`data`, `entries`, `result`) names a shape, not what's in it. Within a few lines the reader can see what it holds, as Go's naming advice puts it for short scopes; once the value travels further, name it after its domain type, especially when that type already has a name: `tableEntries` became `tableRowConfigs`, matching the `TableRowConfigs` type each value is.

## A method name says what its owner and return type don't

`generateConfigFilesSources` became `generateConfigFiles`: the return type already says they are sources. A plural promises more of the same return, not a different container: beside `rowByValue`, `rowsByValue` can only mean every row matching a value.

## A collaborator is `<Subject><Role>`

The subject is a word from the glossary of the code it serves, saying which part of the work it handles; the role is an agent noun saying what it does there (`RowImporter`, `ErrorReporter`), or a plain descriptive noun where no verb fits (`RunLoop`). It takes no coordinator prefix, since the subfolder named after the coordinator already groups them. A codebase with tiers ends the name on the tier word, as its own naming doc says. A role can't reuse another glossary term's word, or the name claims a meaning the glossary gave to something else.

## Parens mean expensive

Getters are for no-argument, side-effect-free derived values that might need re-deriving from updated state (`get schema`, `get client`). Anything that takes an argument or has a side effect is a method, and a value fixed for the object's whole lifetime, such as a file path built once from `import.meta.url`, is a plain field computed once.

Such a value is a getter unless computing it is expensive: a round trip (an API, a fetch, Drive), a nested loop over a whole data set or a file read. Loops and branches don't make it expensive. `TableBaseIdentified.get knownTableId()` branches on the Table's address and stays a getter; `GoogleSheetsAPI.fetchTimeZone()` reads the spreadsheet over the API, so it keeps its `()`. A project file's `projectRead()` reads and parses its file on every call; as a getter it hid a per-item re-read in an import loop. The parens are the reader's signal that this access costs something worth not repeating.

A collaborator, an instance of one of the codebase's own classes, is always a getter, never a cached field. Building one is a cheap `new`, so caching saves nothing, and whether a cached one goes stale depends on its constructor, not on what you pass it.
