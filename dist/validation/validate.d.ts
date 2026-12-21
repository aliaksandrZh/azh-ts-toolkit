import type { NonEmptyPrimitive, Primitive } from "../types/data-types.ts";
export interface NumberValidator {
    positive: () => number;
    negative: () => number;
}
export interface Validator {
    nonEmpty: () => Validator;
    asString: () => string;
    asNumber: () => NumberValidator;
    asBool: () => boolean;
    asEnum: <T extends readonly NonEmptyPrimitive[]>(choices: T) => T[number];
}
export interface SafeNumberValidator {
    positive: () => number | null;
    negative: () => number | null;
}
export interface SafeValidator {
    nonEmpty: () => SafeValidator;
    asString: () => string | null;
    asNumber: () => SafeNumberValidator;
    asBool: () => boolean | null;
    asEnum: <T extends readonly NonEmptyPrimitive[]>(choices: T) => T[number] | null;
}
export declare const validate: (value: Primitive, label?: string) => Validator;
export declare const validateSafe: (value: Primitive, label?: string) => SafeValidator;
