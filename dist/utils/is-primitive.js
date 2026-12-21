export const isNoneEmptyPrimitive = (val) => {
    if (val === null || val === undefined)
        return false;
    return val !== Object(val);
};
export const isPrimitive = (val) => {
    return val !== Object(val);
};
//# sourceMappingURL=is-primitive.js.map