// ADR 0001: a class extends only to join an `Error` family, so a subclass of a project's own `Error` subclass passes, found through its base types rather than its name.
/** @import { Program, Type, TypeChecker } from "typescript-6" */

import { ts } from "./typescriptApi.js";

/** @type {import("eslint").Rule.RuleModule} */
export const extendsOnlyError = {
  meta: {
    type: "suggestion",
    messages: {
      notError:
        "A class extends another only to join an `Error` family; shared state is a plain container a class takes in its props, and behaviour lives on the class that owns its data (code-style ADR 0001; code-style.md, Class shape).",
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    // A file outside every tsconfig has no program, and the rule can't follow a superclass to its declaration.
    /** @type {Program | undefined} */
    const program = services?.program ?? undefined;
    if (program === undefined) return {};
    const nodeMap = services?.esTreeNodeToTSNodeMap;
    const checker = program.getTypeChecker();
    return {
      /** @param {any} node */
      "ClassDeclaration[superClass], ClassExpression[superClass]"(node) {
        // The `extends` clause's instance type, which a class expression has as well as a declaration.
        const superType = checker.getTypeAtLocation(
          nodeMap.get(node.superClass).parent,
        );
        if (isErrorFamily({ type: superType, checker, program })) return;
        context.report({ node: node.superClass, messageId: "notError" });
      },
    };
  },
};

/**
 * @param {{ type: Type, checker: TypeChecker, program: Program }} lookup
 * @returns {boolean}
 */
function isErrorFamily({ type, checker, program }) {
  if (isLibError(type, program)) return true;
  // A mixin's instance type intersects the classes it was built from.
  if (type.isIntersection()) {
    return type.types.some((part) =>
      isErrorFamily({ type: part, checker, program }),
    );
  }
  const declared = classOrInterfaceOf(type);
  if (declared === undefined) return false;
  return checker
    .getBaseTypes(declared)
    .some((base) => isErrorFamily({ type: base, checker, program }));
}

/**
 * @param {Type} type
 * @returns {import("typescript-6").InterfaceType | undefined}
 */
function classOrInterfaceOf(type) {
  const objectFlags = /** @type {import("typescript-6").ObjectType} */ (type)
    .objectFlags;
  if ((objectFlags & ts.ObjectFlags.Reference) !== 0) {
    return /** @type {import("typescript-6").TypeReference} */ (type).target;
  }
  if ((objectFlags & ts.ObjectFlags.ClassOrInterface) === 0) return undefined;
  return /** @type {import("typescript-6").InterfaceType} */ (type);
}

/**
 * @param {Type} type
 * @param {Program} program
 * @returns {boolean}
 */
function isLibError(type, program) {
  const symbol = type.getSymbol();
  if (symbol?.getName() !== "Error") return false;
  return (symbol.getDeclarations() ?? []).some((declaration) =>
    program.isSourceFileDefaultLibrary(declaration.getSourceFile()),
  );
}
