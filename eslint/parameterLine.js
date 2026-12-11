// ADR 0002's line over TypeScript's own nodes and a checker, so a check outside ESLint, run over a TypeScript 6 program, shares it.
/** @import { ParameterDeclaration, Type, TypeChecker } from "typescript-6" */
import { ts } from "./typescriptApi.js";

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
  const fields = typeNode.members.filter(ts.isPropertySignature);
  if (fields.length !== typeNode.members.length) return undefined;
  const isWholeOptional = isOptionalParameter(parameter);
  return fields.map((member) => ({
    name: member.name.getText(),
    type: checker.getTypeAtLocation(member),
    isOptional: isWholeOptional || member.questionToken !== undefined,
  }));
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
