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

const isAbsent = (value: Primitive): value is null | undefined =>
  value === undefined || value === null;

const fail = (message: string): never => {
  throw new Error(message);
};

export const validate = (value: Primitive, label = "value"): Validator => {
  return {
    nonEmpty: () => {
      if (isAbsent(value) || value === "") {
        fail(`${label} must not be empty`);
      }
      return validate(value, label);
    },
    asString: () => {
      if (isAbsent(value)) fail(`${label} must be a valid string`);
      return String(value);
    },
    asNumber: () => {
      // Coerces the value to a number ("42" → 42) rather than type-checking.
      // undefined, null and "" are rejected explicitly: Number() would coerce them to 0.
      if (isAbsent(value) || value === "") fail(`${label} must be a valid number`);
      const num = Number(value);
      if (Number.isNaN(num)) fail(`${label} must be a valid number`);

      return {
        positive: () => {
          if (num <= 0) fail(`${label} must be a positive number`);
          return num;
        },
        negative: () => {
          if (num >= 0) fail(`${label} must be a negative number`);
          return num;
        },
      };
    },
    asBool: () => {
      // Coerces rather than type-checking: "true"/"1"/"TRUE" → true, "false"/"0"/"FALSE" → false.
      if (typeof value === "boolean") return value;
      if (typeof value === "number") {
        if (value === 1) return true;
        if (value === 0) return false;
      }
      if (typeof value === "string") {
        const lowered = value.toLowerCase();
        if (lowered === "true" || lowered === "1") return true;
        if (lowered === "false" || lowered === "0") return false;
      }
      return fail(
        `${label} must be a valid boolean. Acceptable string values: 'true', 'false', '0', '1'`,
      );
    },
    asEnum: <T extends readonly NonEmptyPrimitive[]>(choices: T): T[number] => {
      if (!choices.includes(value as NonEmptyPrimitive)) {
        fail(`${label} must be one of: ${choices.join(", ")}`);
      }
      return value as T[number];
    },
  };
};

const attempt = <T>(fn: () => T): T | null => {
  try {
    return fn();
  } catch {
    return null;
  }
};

// A validator whose every step fails: lets a safe chain continue returning null
// after the first failed check instead of crashing on a null chain link.
const failedSafeValidator = (): SafeValidator => {
  return {
    nonEmpty: () => failedSafeValidator(),
    asString: () => null,
    asNumber: () => ({ positive: () => null, negative: () => null }),
    asBool: () => null,
    asEnum: () => null,
  };
};

export const validateSafe = (value: Primitive, label = "value"): SafeValidator => {
  return {
    nonEmpty: () => {
      const passed = attempt(() => {
        validate(value, label).nonEmpty();
        return true;
      });
      return passed ? validateSafe(value, label) : failedSafeValidator();
    },
    asString: () => attempt(() => validate(value, label).asString()),
    asNumber: () => {
      const num = attempt(() => validate(value, label).asNumber());
      return {
        positive: () => (num === null ? null : attempt(() => num.positive())),
        negative: () => (num === null ? null : attempt(() => num.negative())),
      };
    },
    asBool: () => attempt(() => validate(value, label).asBool()),
    asEnum: (choices) => attempt(() => validate(value, label).asEnum(choices)),
  };
};
