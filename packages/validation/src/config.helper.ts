import { isNoneEmptyPrimitive } from "./helpers/is-primitive.ts";
import type { NonEmptyPrimitive } from "./helpers/types.ts";

export const getConfig = (key: string, options: Record<string, unknown>) => {
  const raw = options[key];

  const parse = (val: NonEmptyPrimitive) => {
    const asNumberOrThrow = () => {
      const num = Number(val);
      if (Number.isNaN(num)) {
        throw new Error(`${key} must be a valid number`);
      }
      return num;
    };

    return {
      asString: () => val.toString() ?? '',
      asNumber: () => {
        const num = asNumberOrThrow();
        return {
          positive: () => {
            if (num <= 0) {
              throw new Error(`${key} must be a positive number`);
            }
            return num;
          },
          negative: () => {
            if (num >= 0) {
              throw new Error(`${key} must be a negative number`);
            }
            return num;
          },
        };
      },
      asBool: () => {
        if (typeof val === "boolean") {
          return val;
        }
        if (typeof val === "number") {
          val = val.toString();
        }
        if (typeof val === "string") {
          const lower = val.toLowerCase();
          if (lower === 'true' || lower === '1') return true;
          if (lower === 'false' || lower === '0') return false;
          throw new Error(`${key} invalid string value. Acceptable string values: 'true', 'false', '0', '1'"`);
        }
        throw new Error(`Unable to parse the ${key} (asBool)`);
      },
      asEnum: <T extends readonly NonEmptyPrimitive[]>(choices: T): T[number] => {
        if (!choices.includes(val)) {
          throw new Error(`${key} must be one of: ${choices.join(', ')}`);
        }
        return val;
      },
    };
  };

  return {
    required: () => {
      if (!raw) throw new Error(`Missing required variable: ${key}`);

      if (!isNoneEmptyPrimitive(raw)) {
        throw new Error(`Missing required variable: ${key}`);
      }

      return parse(raw);
    },
    default: (fallback: NonEmptyPrimitive) => {
      const val = isNoneEmptyPrimitive(raw) ? raw : fallback;
      return parse(val);
    },
  };
}

export const getEnv = (key: string) => {
  return getConfig(key, process.env);
};
