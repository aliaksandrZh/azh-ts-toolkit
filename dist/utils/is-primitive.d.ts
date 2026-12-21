import type { NonEmptyPrimitive, Primitive } from "./types.ts";
export declare const isNoneEmptyPrimitive: (val: unknown) => val is NonEmptyPrimitive;
export declare const isPrimitive: (val: unknown) => val is Primitive;
