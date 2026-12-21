import type { NonEmptyPrimitive } from "../types/data-types.ts";
import { type Validator } from "./validate.ts";
export interface Readable {
    required: () => Validator;
    default: (fallback: NonEmptyPrimitive) => Validator;
}
export declare const read: (options: Record<string, unknown>, key: string) => Readable;
