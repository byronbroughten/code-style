// ADR 0002's line and its exemptions over TypeScript's own nodes and a checker, so a check outside ESLint, run over a TypeScript 6 program, shares it.
/** @import { Declaration, ParameterDeclaration, Program, SignatureDeclaration, Type, TypeChecker, TypeElement } from "typescript-6" */
import { ts } from "./typescriptApi.js";

const equalName = /Equals?$/;
const orEqualName = /OrEquals?$/;

/**
 * A parameter as the line counts it: a positional parameter, or a field of a destructured object once unwrapped.
 * @typedef {{ name: string, type: Type, isOptional: boolean }} ParameterSlot
 */

/**
 * The triggers a signature crosses, each named for a message; none means it stays positional.
 * @param {ParameterSlot[]} slots
 * @param {TypeChecker} checker
 * @returns {string[]}
 */
export function parameterTriggers(slots, checker) {
  /** @type {string[]} */
  const triggers = [];
  if (slots.length >= 3) triggers.push("three or more parameters");
  const pair = swappablePair(slots, checker);
  if (pair !== undefined) {
    triggers.push(
      `a swappable pair, \`${pair[0].name}\` and \`${pair[1].name}\``,
    );
  }
  const flag = slots.find((slot) => isBoolean(slot.type));
  if (flag !== undefined) triggers.push(`a boolean, \`${flag.name}\``);
  if (slots.filter((slot) => slot.isOptional).length >= 2) {
    triggers.push("two optional parameters");
  }
  return triggers;
}

/**
 * Each parameter but a `this:` one, a rest parameter counting as one.
 * @param {readonly ParameterDeclaration[]} parameters
 * @param {TypeChecker} checker
 * @returns {ParameterSlot[]}
 */
export function parameterSlots(parameters, checker) {
  return parameters
    .filter((parameter) => !isThisParameter(parameter))
    .map((parameter) => ({
      name: parameter.name.getText(),
      type: declaredTypeOf(parameter, checker),
      isOptional: isOptionalParameter(parameter),
    }));
}

/**
 * The fields a destructured, inline-typed object parameter would unwrap to; `undefined` for any other parameter, a whole value or a named type.
 * @param {ParameterDeclaration} parameter
 * @param {TypeChecker} checker
 * @returns {ParameterSlot[] | undefined}
 */
export function unwrappedSlots(parameter, checker) {
  const typeNode = parameter.type;
  if (!ts.isObjectBindingPattern(parameter.name)) return undefined;
  if (typeNode === undefined || !ts.isTypeLiteralNode(typeNode)) {
    return undefined;
  }
  return fieldSlots({ members: typeNode.members, parameter, checker });
}

/**
 * The fields an object type's members would unwrap to as the parameter's slots; `undefined` when a member isn't a plain field.
 * @param {{ members: readonly TypeElement[], parameter: ParameterDeclaration, checker: TypeChecker }} fieldsOf
 * @returns {ParameterSlot[] | undefined}
 */
export function fieldSlots({ members, parameter, checker }) {
  const fields = members.filter(ts.isPropertySignature);
  if (fields.length !== members.length) return undefined;
  const isWholeOptional = isOptionalParameter(parameter);
  return fields.map((member) => ({
    name: member.name.getText(),
    type: checker.getTypeAtLocation(member),
    isOptional: isWholeOptional || member.questionToken !== undefined,
  }));
}

/**
 * Whether the signature, with the parameter at `index` unwrapped in place to these fields, crosses none of the triggers.
 * @param {{ signature: SignatureDeclaration, index: number, fields: ParameterSlot[], checker: TypeChecker }} unwrapping
 * @returns {boolean}
 */
export function isBelowLineUnwrapped({ signature, index, fields, checker }) {
  const slots = parameterSlots(signature.parameters, checker);
  const at = index - (signature.parameters.length - slots.length);
  const unwrapped = [...slots.slice(0, at), ...fields, ...slots.slice(at + 1)];
  return parameterTriggers(unwrapped, checker).length === 0;
}

/**
 * The exemptions both directions share: a callback written as a call argument, a boolean-returning `…Equal` or `…Equals` function, and a function typed by a receiving type the repo owns.
 * @param {SignatureDeclaration} signature
 * @param {Program} program
 * @returns {boolean}
 */
export function isExemptSignature(signature, program) {
  return (
    isCallArgument(signature) ||
    isEqualityCheck(signature, program.getTypeChecker()) ||
    isTypedByRepo(signature, program)
  );
}

/**
 * @param {SignatureDeclaration} signature
 * @returns {boolean}
 */
function isCallArgument(signature) {
  const { parent } = signature;
  return (
    (ts.isCallExpression(parent) || ts.isNewExpression(parent)) &&
    (parent.arguments ?? []).some((argument) => argument === signature)
  );
}

// Equality is symmetric, so a swapped call can't change the answer.
/**
 * @param {SignatureDeclaration} signature
 * @param {TypeChecker} checker
 * @returns {boolean}
 */
function isEqualityCheck(signature, checker) {
  const name = signatureNameOf(signature);
  if (name === undefined || !equalName.test(name) || orEqualName.test(name)) {
    return false;
  }
  const resolved = checker.getSignatureFromDeclaration(signature);
  if (resolved === undefined) return false;
  const returned = checker.getReturnTypeOfSignature(resolved);
  return (returned.flags & ts.TypeFlags.BooleanLike) !== 0;
}

/**
 * A signature's own name, or the name of the variable it initializes.
 * @param {SignatureDeclaration} signature
 * @returns {string | undefined}
 */
export function signatureNameOf(signature) {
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
  // Not isSourceFileFromExternalLibrary, which marks a sibling workspace package reached through its node_modules symlink; the resolved path is the package's own.
  return !(
    program.isSourceFileDefaultLibrary(sourceFile) ||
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

/**
 * @param {ParameterSlot[]} slots
 * @param {TypeChecker} checker
 * @returns {[ParameterSlot, ParameterSlot] | undefined}
 */
function swappablePair(slots, checker) {
  for (const [index, first] of slots.entries()) {
    for (const second of slots.slice(index + 1)) {
      if (isSwappable([first.type, second.type], checker)) {
        return [first, second];
      }
    }
  }
  return undefined;
}

// Each type is taken without `undefined`, as declared, so a literal type stays narrow; `any` never counts.
/**
 * @param {[Type, Type]} pair
 * @param {TypeChecker} checker
 * @returns {boolean}
 */
function isSwappable([first, second], checker) {
  const firsts = definedMembersOf(first);
  const seconds = definedMembersOf(second);
  if ([...firsts, ...seconds].some(isAny)) return false;
  return (
    firsts.every((member) => checker.isTypeAssignableTo(member, second)) &&
    seconds.every((member) => checker.isTypeAssignableTo(member, first))
  );
}

/**
 * @param {Type} type
 * @returns {boolean}
 */
function isBoolean(type) {
  const members = definedMembersOf(type);
  return (
    members.length > 0 &&
    members.every((member) => (member.flags & ts.TypeFlags.BooleanLike) !== 0)
  );
}

/**
 * @param {Type} type
 * @returns {Type[]}
 */
function definedMembersOf(type) {
  const members = type.isUnion() ? type.types : [type];
  return members.filter(
    (member) => (member.flags & ts.TypeFlags.Undefined) === 0,
  );
}

/**
 * @param {Type} type
 * @returns {boolean}
 */
function isAny(type) {
  return (type.flags & ts.TypeFlags.Any) !== 0;
}

/**
 * @param {ParameterDeclaration} parameter
 * @param {TypeChecker} checker
 * @returns {Type}
 */
function declaredTypeOf(parameter, checker) {
  if (parameter.type !== undefined) {
    return checker.getTypeFromTypeNode(parameter.type);
  }
  return checker.getTypeAtLocation(parameter);
}

/**
 * @param {ParameterDeclaration} parameter
 * @returns {boolean}
 */
function isOptionalParameter(parameter) {
  return (
    parameter.questionToken !== undefined || parameter.initializer !== undefined
  );
}

/**
 * @param {ParameterDeclaration} parameter
 * @returns {boolean}
 */
function isThisParameter(parameter) {
  return ts.isIdentifier(parameter.name) && parameter.name.text === "this";
}
