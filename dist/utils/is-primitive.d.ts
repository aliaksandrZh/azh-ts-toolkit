import type { NonEmptyPrimitive, Primitive } from "../types/index.ts";
export declare const isNoneEmptyPrimitive: (val: unknown) => val is NonEmptyPrimitive;
export declare const isPrimitive: (val: unknown) => val is Primitive;
