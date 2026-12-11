# No class inheritance for sharing code; only Error families extend

A class extends another only to join an `Error` family that callers catch by type, a subclass of a project's own `Error` subclass included. Shared state is one plain container with no methods, which a function takes positionally and a class in its props; behaviour lives on the class that owns its data, and a type callers rely on is a small type declared where it is used, or the concrete class when one class remains. We chose composition over Base classes because a Base gathers whatever two collaborators share, nothing moves it back down, and every subclass inherits all of it, so a reader can't tell from a class what it depends on; with its dependencies in its props, a reader opens that class and the helpers it names, and nothing else.

## Considered Options

- **Keep Base classes, limited by lint to fields, a constructor and getters**: rejected, since a Base still collects shared state and helpers by default, and its subclasses still inherit dependencies they don't use.
- **Composition everywhere, `Error` included**: rejected, since `instanceof` on an error family is how callers catch a category of failure.

## Consequences

- **A coordinator wires each collaborator's props explicitly**, which costs a line per dependency and makes each dependency visible.
- **The shared state object is built once at the top**, by a coordinator, an entry point or a test; a class takes it as `constructor(readonly props: { state; … })` and holds it as a public read-only `state` field.
- **The shared state object must hold no methods**, or it becomes the next Base.
- **`protected` goes**: a class holds the rest of its data privately.
- **`style/extends-only-error` checks the rule**, following a superclass through its types so an `Error` family's subclasses pass; a project turns it on for each area with no other `extends` left.
