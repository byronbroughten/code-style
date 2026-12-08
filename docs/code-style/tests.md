# Test code style

Disclosed from [`docs/code-style.md`](../code-style.md).

All of docs/code-style.md applies to test code as-is.

## Outcomes over calls

The settled rule in `docs/code-style.md` asks a test to assert what a caller can observe: a return value, the state a fake is left in, a message shown. A test that asserts which calls were made, how many, or with what arguments is coupled to the route the code takes, so it breaks when an internal refactor keeps the behaviour and passes when the calls are right but the outcome is wrong. A call count is the contract only when the count is what a caller pays for, such as round trips to a rate-limited API, and such a test says so in its name ("costs one read").

## A test pins the tunable default it depends on

A default such as a limit threshold gets tuned without touching any test. A test that leans on the default's current value, by reading 0.95 as "past the pause", breaks once the default moves above 0.95, even though the behaviour under test is unchanged. Pinning the setting in the test's fixture keeps the test's reading and the threshold it's measured against in one place, so a printed figure such as "95%" can stay a literal. A test whose subject is the default itself, such as "holds a step at the default 5-hour pause", reads the default instead of copying its number, so it follows each retune.

## Module state in a project without per-file isolation

A project set to `isolate: false` lets the test files that land in one worker share that worker's module cache, so a module's state, an automock's implementation and a module loaded behind `vi.doMock` outlive the file that set them, and reach whichever file the worker runs next. A project switches only when a whole-suite check with isolation off measured faster than with it on, and each setting's comment in its Vitest config gives the measurement.

| Project | Isolation | What resets between files |
| --- | --- | --- |
| The framework's `framework`, `valueKinds` and `scripts` | off | Each setup file empties the config registers before installing its own ([the framework's testing doc](https://github.com/byronbroughten/sheets-framework/blob/master/docs/testing.md#three-test-programs-three-config-sets)). |
| `utils` | off | Its config's `restoreMocks` and `unstubGlobals`. |
| The workspace root's `root`: its hooks, skills and scripts | off | The root config's `restoreMocks` and `unstubGlobals`. A file that automocks a module with `vi.mock` resets those mocks in `afterEach` as well as `beforeEach`, so its last test's implementations don't reach the next file. A file that reloads a module behind `vi.doMock` calls `vi.resetModules()` after `vi.doUnmock`, so a later file doesn't import the copy bound to the fake. |
| The workspace root's `runner` | off | The root config's `restoreMocks` and `unstubGlobals`. A file that mocks `node:fs` resets modules before its imports with `vi.hoisted(() => vi.resetModules())`, since an earlier file may have loaded them over the real one, and again in `afterAll`, so a later file doesn't import the copy bound to the mock. A shared fixture registers its hooks from a `use…()` function each file calls, never at its top level, which would reach only the first file to load it. |
| `code-style` | on | Each file loads its own module graph; its config's comment gives why it stays on. |
| The workspace root's `real-estate` | on | Not a candidate. |

**A test that needs fresh module state gets it one way: a reset the module exposes for tests, as the framework's `resetInstalledConfigs`, or `vi.resetModules()` followed by a dynamic `import()`.** In a file with a `vi.mock`, Vitest hoists the mock and turns the static imports into dynamic ones after it, so `vi.hoisted(() => vi.resetModules())` is that same route. A test-only reset is called from a setup file or a test hook, never from production code.

## Test speed

A package's tests run before any change to it, or to a package it depends on, is called done, so a cost in one test is paid on every such run, and a suite gets slow one reasonable-looking test at a time.

### A test starts a process only when that process is what it tests

Spawning a process costs far more than a function call, and most of a test's behaviour doesn't depend on it. Tests that do start one share each run, by [the rule on costly runs](#a-run-of-the-code-under-test-costing-more-than-a-few-milliseconds-runs-once-per-scenario-and-each-test-asserts-on-that-runs-result).

### A fixture costing more than a few milliseconds is built once per file and copied or reset for each test

Each test still starts from a clean fixture, and only the first pays to build it.

### A run of the code under test costing more than a few milliseconds runs once per scenario, and each test asserts on that run's result

Each test that runs the subject in full to read one part of the same output adds a full run, though each looks reasonable on its own. A test whose setup differs is a different scenario, so there is no run for it to share.

### A test never really waits: time goes through an injected clock or fake timers

A real wait costs its full length on every run, and one tuned to pass on a quiet machine flakes on a loaded one.

### A test reaches no network and opens no real port

Either one makes the result depend on what is outside the test, and a port also collides with the tests running beside it.
