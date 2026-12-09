# No class inheritance for sharing code; only Error families extend

A class extends another only to join an `Error` family that callers catch by type. Shared state is one data-only object passed as `{ state }`, behaviour lives on the class that owns its data, and a type callers rely on is a small type declared where it is used. We chose composition over Base classes because a Base gathers whatever two collaborators share, nothing moves it back down, and every subclass inherits all of it, so a reader can't tell from a class what it depends on; with its dependencies in its props, a reader opens that class and the helpers it names, and nothing else.

Source: byronbroughten/byro-repo#1652

## Considered Options

- **Keep Base classes, limited by lint to fields, a constructor and getters**: rejected, since a Base still collects shared state and helpers by default, and its subclasses still inherit dependencies they don't use.
- **Composition everywhere, `Error` included**: rejected, since `instanceof` on an error family is how callers catch a category of failure.

## Consequences

- **A coordinator wires each collaborator's props explicitly**, which costs a line per dependency and makes each dependency visible.
- **The shared state object must hold no methods**, or it becomes the next Base.
- **`protected` goes**: state is private to each class that holds it.
