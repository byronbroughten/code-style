// ADR 0002's line in both directions: positional parameters that cross it go in one object, and a destructured object below it unwraps to positional.
/** @import { Declaration, Program, SignatureDeclaration, Type, TypeChecker } from "typescript-6" */

import {
  parameterSlots,
  parameterTriggers,
  unwrappedSlots,
} from "./parameterLine.js";
import { ts } from "./typescriptApi.js";

// Interface method signatures and function types count, so a repo-owned type is reported for the functions it receives.
const functionForms = [
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSDeclareFunction",
  "TSEmptyBodyFunctionExpression",
  "TSMethodSignature",
  "TSFunctionType",
  "TSCallSignatureDeclaration",
  "TSConstructSignatureDeclaration",
  "TSConstructorType",
];
const line =
  "ADR 0002's line puts parameters in one object at three or more, a pair that could be swapped and still compile, a boolean even alone, or two optional ones, and keeps them positional below it (code-style.md, Idioms)";
const exemptions =
  "Exempt: a callback written as a call argument; a function typed by what receives it, reported at that type when the repo owns it; a type predicate or assertion function, from the object direction only; a boolean-returning `…Equal` or `…Equals` function; and, by a disable comment with its reason, a signature an outside package's type fixes or a function a runtime calls by name.";
const equalName = /Equals?$/;
const orEqualName = /OrEquals?$/;

/** @type {import("eslint").Rule.RuleModule} */
export const parameterShape = {
  meta: {
    type: "suggestion",
    messages: {
      toObject: `{{triggers}}: these parameters go in one object. ${line}. ${exemptions}`,
      toPositional: `This destructured object goes positional: unwrapped, the signature crosses none of the triggers. ${line}. ${exemptions}`,
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    // A file outside every tsconfig has no program, and the rule can't read its types.
    /** @type {Program | undefined} */
    const program = services?.program ?? undefined;
    if (program === undefined) return {};
    const nodeMap = services?.esTreeNodeToTSNodeMap;
    const checker = program.getTypeChecker();
    return {
      /** @param {any} node */
      [functionForms.join(", ")](node) {
        if (isCallArgument(node)) return;
        /** @type {SignatureDeclaration} */
        const signature = nodeMap.get(node);
        if (isEqualityCheck(signature, checker)) return;
        const slots = parameterSlots(signature.parameters, checker);
        const triggers = isPredicate(signature)
          ? []
          : parameterTriggers(slots, checker);
        const unwrappedParameters = belowLineObjects(signature, checker);
        if (triggers.length === 0 && unwrappedParameters.length === 0) return;
        if (isTypedByRepo(signature, program)) return;
        if (triggers.length > 0) {
          context.report({
            node,
            messageId: "toObject",
            data: { triggers: triggers.join(", ") },
          });
        }
        for (const index of unwrappedParameters) {
          context.report({
            node: node.params[index],
            messageId: "toPositional",
          });
        }
      },
    };
  },
};

/**
 * The indexes of the destructured objects whose fields, unwrapped in place, would cross none of the triggers.
 * @param {SignatureDeclaration} signature
 * @param {TypeChecker} checker
 * @returns {number[]}
 */
function belowLineObjects(signature, checker) {
  const slots = parameterSlots(signature.parameters, checker);
  const thisCount = signature.parameters.length - slots.length;
  return signature.parameters.flatMap((parameter, index) => {
    const fields = unwrappedSlots(parameter, checker);
    if (fields === undefined) return [];
    const at = index - thisCount;
    const unwrapped = [
      ...slots.slice(0, at),
      ...fields,
      ...slots.slice(at + 1),
    ];
    return parameterTriggers(unwrapped, checker).length === 0 ? [index] : [];
  });
}

/**
 * @param {any} node
 * @returns {boolean}
 */
function isCallArgument(node) {
  const { parent } = node;
  return (
    (parent.type === "CallExpression" || parent.type === "NewExpression") &&
    parent.arguments.includes(node)
  );
}

/**
 * @param {SignatureDeclaration} signature
 * @returns {boolean}
 */
function isPredicate(signature) {
  return signature.type !== undefined && ts.isTypePredicateNode(signature.type);
}

// Equality is symmetric, so a swapped call can't change the answer.
/**
 * @param {SignatureDeclaration} signature
 * @param {TypeChecker} checker
 * @returns {boolean}
 */
function isEqualityCheck(signature, checker) {
  const name = nameOf(signature);
  if (name === undefined || !equalName.test(name) || orEqualName.test(name)) {
    return false;
  }
  const resolved = checker.getSignatureFromDeclaration(signature);
  if (resolved === undefined) return false;
  const returned = checker.getReturnTypeOfSignature(resolved);
  return (
    (returned.flags & ts.TypeFlags.BooleanLike) !== 0 ||
    isBooleanUnion(returned)
  );
}

/**
 * @param {Type} type
 * @returns {boolean}
 */
function isBooleanUnion(type) {
  return (
    type.isUnion() &&
    type.types.every(
      (member) => (member.flags & ts.TypeFlags.BooleanLike) !== 0,
    )
  );
}

/**
 * @param {SignatureDeclaration} signature
 * @returns {string | undefined}
 */
function nameOf(signature) {
  const declared = ts.getNameOfDeclaration(signature);
  if (declared !== undefined) return declared.getText();
  const { parent } = signature;
  if (ts.isVariableDeclaration(parent)) return parent.name.getText();
  return undefined;
}

// A function typed by what receives it is reported at that type when the repo owns it; an outside package's type can't change, so the function takes a disable comment.
/**
 * @param {SignatureDeclaration} signature
 * @param {Program} program
 * @returns {boolean}
 */
function isTypedByRepo(signature, program) {
  const receiving = receivingDeclaration(signature, program.getTypeChecker());
  if (receiving === undefined) return false;
  const sourceFile = receiving.getSourceFile();
  return !(
    program.isSourceFileDefaultLibrary(sourceFile) ||
    program.isSourceFileFromExternalLibrary(sourceFile) ||
    sourceFile.fileName.includes("/node_modules/")
  );
}

/**
 * @param {SignatureDeclaration} signature
 * @param {TypeChecker} checker
 * @returns {Declaration | undefined}
 */
function receivingDeclaration(signature, checker) {
  if (
    ts.isMethodDeclaration(signature) &&
    ts.isObjectLiteralExpression(signature.parent)
  ) {
    const objectType = checker.getContextualType(signature.parent);
    if (objectType === undefined) return undefined;
    const property = checker.getPropertyOfType(
      objectType.getNonNullableType(),
      signature.name.getText(),
    );
    return property?.declarations?.[0];
  }
  if (ts.isFunctionExpression(signature) || ts.isArrowFunction(signature)) {
    const receivingType = checker.getContextualType(signature);
    return receivingType
      ?.getNonNullableType()
      .getCallSignatures()[0]
      ?.getDeclaration();
  }
  return undefined;
}
