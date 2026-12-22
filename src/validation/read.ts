import type { NonEmptyPrimitive, Primitive } from "../types/data-types.ts";
import { validate, type Validator } from "./validate.ts";

export interface Readable {
  required: (errorMessage?: string) => Validator;
  default: (fallback: NonEmptyPrimitive) => Validator;
}

const isScalarValue = (value: unknown): value is Primitive =>
  value === undefined ||
  value === null ||
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean";

export const read = (options: Record<string, unknown>, key: string): Readable => {
  const raw = options[key];

  const validated = () => {
    if (!isScalarValue(raw)) {
      throw new Error(`${key} must be a string, number or boolean`);
    }
    return validate(raw, key);
  };

  return {
    required: (errorMessage?: string) => {
      if (raw === undefined) throw new Error(errorMessage ?? `Missing required value: ${key}`);
      return validated();
    },
    default: (fallback) => (raw === undefined ? validate(fallback, key) : validated()),
  };
};
