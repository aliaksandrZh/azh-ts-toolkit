import type { NonEmptyPrimitive, Primitive } from "../types/index.ts";

export const isNoneEmptyPrimitive = (val: unknown): val is NonEmptyPrimitive => {
  if (val === null || val === undefined) return false;
  return val !== Object(val);
}


export const isPrimitive = (val: unknown): val is Primitive => {
  return val !== Object(val);
}
