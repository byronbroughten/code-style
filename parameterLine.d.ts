// Types the ./parameterLine export, eslint/parameterLine.js, for a TypeScript importer that loads no JavaScript from node_modules.
import type {
  Declaration,
  ParameterDeclaration,
  Program,
  SignatureDeclaration,
  Type,
  TypeChecker,
  TypeElement,
} from "typescript-6";

export interface ParameterSlot {
  name: string;
  type: Type;
  isOptional: boolean;
}

export declare function parameterTriggers(
  slots: ParameterSlot[],
  checker: TypeChecker,
): string[];

export declare function parameterSlots(
  parameters: readonly ParameterDeclaration[],
  checker: TypeChecker,
): ParameterSlot[];

export declare function unwrappedSlots(
  parameter: ParameterDeclaration,
  checker: TypeChecker,
): ParameterSlot[] | undefined;

export declare function fieldSlots(fieldsOf: {
  members: readonly TypeElement[];
  parameter: ParameterDeclaration;
  checker: TypeChecker;
}): ParameterSlot[] | undefined;

export declare function isBelowLineUnwrapped(unwrapping: {
  signature: SignatureDeclaration;
  index: number;
  fields: ParameterSlot[];
  checker: TypeChecker;
}): boolean;

export declare function namedTypeSlots(
  parameter: ParameterDeclaration,
  checker: TypeChecker,
): ParameterSlot[] | undefined;

export declare function plainMembersOf(
  declaration: Declaration,
): readonly TypeElement[] | undefined;

export declare function disabledNodeOf(
  signature: SignatureDeclaration,
  parameter: ParameterDeclaration,
): SignatureDeclaration | ParameterDeclaration | undefined;

export declare function isExemptSignature(
  signature: SignatureDeclaration,
  program: Program,
): boolean;

export declare function signatureNameOf(
  signature: SignatureDeclaration,
): string | undefined;
