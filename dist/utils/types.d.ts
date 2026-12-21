declare const __brand: unique symbol;
export type Brand<T, TBrand extends string> = T & {
    readonly [__brand]: TBrand;
};
export type NonEmptyPrimitive = string | number | boolean;
export type Primitive = NonEmptyPrimitive | null | undefined;
export {};
