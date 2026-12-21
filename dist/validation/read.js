import { validate } from "./validate.js";
const isScalarValue = (value) => value === undefined ||
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean";
export const read = (options, key) => {
    const raw = options[key];
    const validated = () => {
        if (!isScalarValue(raw)) {
            throw new Error(`${key} must be a string, number or boolean`);
        }
        return validate(raw, key);
    };
    return {
        required: () => {
            if (raw === undefined)
                throw new Error(`Missing required value: ${key}`);
            return validated();
        },
        default: (fallback) => (raw === undefined ? validate(fallback, key) : validated()),
    };
};
//# sourceMappingURL=read.js.map