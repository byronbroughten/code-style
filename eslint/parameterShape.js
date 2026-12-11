// ADR 0002's line in both directions: positional parameters that cross it go in one object, and a destructured object below it unwraps to positional.
/** @import { ParameterDeclaration, SignatureDeclaration, TypeChecker } from "typescript-6" */

import {
  disabledNodeOf,
  isBelowLineUnwrapped,
  isExemptSignature,
  namedTypeSlots,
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
  "Exempt: a callback written as a call argument; a function typed by what receives it, reported at that type when the repo owns it; a type predicate or assertion function, from the object direction only; a boolean-returning function named `…Equal` or `…Equals` without `OrEqual`; and, by a disable comment with its reason, a signature an outside package's type fixes or a function a runtime calls by name.";

/** @type {import("eslint").Rule.RuleModule} */
export const parameterShape = {
  meta: {
    type: "suggestion",
    messages: {
      toObject: `{{triggers}}: these parameters go in one object. ${line}. ${exemptions}`,
      toPositional: `This destructured object goes positional: unwrapped, the signature crosses none of the triggers. ${line}. ${exemptions}`,
      // Only ever reported under this rule's disable comment, which the named-bag check reads as its exemption.
      namedBag: `This destructured named type goes positional where it only carries this function's arguments, as the named-bag check judges. ${line}. ${exemptions}`,
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    // A file outside every tsconfig has no program, and the rule can't read its types.
    /** @type {import("typescript-6").Program | undefined} */
    const program = services?.program ?? undefined;
    if (program === undefined) return {};
    const nodeMap = services?.esTreeNodeToTSNodeMap;
    const checker = program.getTypeChecker();
    return {
      /** @param {any} node */
      [functionForms.join(", ")](node) {
        /** @type {SignatureDeclaration} */
        const signature = nodeMap.get(node);
        const slots = parameterSlots(signature.parameters, checker);
        const triggers = isPredicate(signature)
          ? []
          : parameterTriggers(slots, checker);
        const belowLineIndexes = belowLineObjectIndexes(signature, checker);
        const namedBagNodes = disabledNamedBagNodes(signature, checker);
        if (
          triggers.length === 0 &&
          belowLineIndexes.length === 0 &&
          namedBagNodes.length === 0
        ) {
          return;
        }
        if (isExemptSignature(signature, program)) return;
        for (const namedBagNode of namedBagNodes) {
          context.report({
            node:
              namedBagNode === signature
                ? node
                : node.params[signature.parameters.indexOf(namedBagNode)],
            messageId: "namedBag",
          });
        }
        if (triggers.length > 0) {
          context.report({
            node,
            messageId: "toObject",
            data: { triggers: triggers.join(", ") },
          });
        }
        for (const index of belowLineIndexes) {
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
function belowLineObjectIndexes(signature, checker) {
  return signature.parameters.flatMap((parameter, index) => {
    const fields = unwrappedSlots(parameter, checker);
    if (fields === undefined) return [];
    return isBelowLineUnwrapped({ signature, index, fields, checker })
      ? [index]
      : [];
  });
}

/**
 * The nodes carrying this rule's disable comment over a destructured named type below the line: the named-bag check reads that comment as its exemption, so reporting the shape here keeps ESLint from pruning the comment as unused.
 * @param {SignatureDeclaration} signature
 * @param {TypeChecker} checker
 * @returns {(SignatureDeclaration | ParameterDeclaration)[]}
 */
function disabledNamedBagNodes(signature, checker) {
  return signature.parameters.flatMap((parameter, index) => {
    const disabledNode = disabledNodeOf(signature, parameter);
    if (disabledNode === undefined) return [];
    const fields = namedTypeSlots(parameter, checker);
    if (fields === undefined) return [];
    return isBelowLineUnwrapped({ signature, index, fields, checker })
      ? [disabledNode]
      : [];
  });
}

/**
 * @param {SignatureDeclaration} signature
 * @returns {boolean}
 */
function isPredicate(signature) {
  return signature.type !== undefined && ts.isTypePredicateNode(signature.type);
}
