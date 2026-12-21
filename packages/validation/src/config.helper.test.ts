import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getEnv } from "./config.helper.ts";

const TEST_KEY = "ENV_HELPER_TEST_VARIABLE";

describe("getEnv", () => {
  beforeEach(() => {
    delete process.env[TEST_KEY];
  });

  afterEach(() => {
    delete process.env[TEST_KEY];
  });

  describe("required", () => {
    it("throws when the variable is missing", () => {
      expect(() => getEnv(TEST_KEY).required()).toThrow(
        `Missing required variable: ${TEST_KEY}`,
      );
    });

    it("throws when the variable is an empty string", () => {
      process.env[TEST_KEY] = "";
      expect(() => getEnv(TEST_KEY).required()).toThrow(
        `Missing required variable: ${TEST_KEY}`,
      );
    });

    it("returns a parser when the variable is set", () => {
      process.env[TEST_KEY] = "value";
      expect(getEnv(TEST_KEY).required().asString()).toBe("value");
    });
  });

  describe("default", () => {
    it("uses the fallback value when the variable is missing", () => {
      expect(getEnv(TEST_KEY).default("fallback").asString()).toBe("fallback");
    });

    it("uses the actual value when the variable is set", () => {
      process.env[TEST_KEY] = "actual";
      expect(getEnv(TEST_KEY).default("fallback").asString()).toBe("actual");
    });
  });

  describe("positive", () => {
    it("returns a positive number", () => {
      process.env[TEST_KEY] = "5";
      expect(getEnv(TEST_KEY).required().asNumber().positive()).toBe(5);
    });

    it("accepts a numeric string", () => {
      process.env[TEST_KEY] = "0.25";
      expect(getEnv(TEST_KEY).required().asNumber().positive()).toBe(0.25);
    });

    it("throws for zero", () => {
      process.env[TEST_KEY] = "0";
      expect(() => getEnv(TEST_KEY).required().asNumber().positive()).toThrow(
        `${TEST_KEY} must be a positive number`,
      );
    });

    it("throws for a negative number", () => {
      process.env[TEST_KEY] = "-3";
      expect(() => getEnv(TEST_KEY).required().asNumber().positive()).toThrow(
        `${TEST_KEY} must be a positive number`,
      );
    });

    it("throws for a non-numeric value", () => {
      process.env[TEST_KEY] = "not-a-number";
      expect(() => getEnv(TEST_KEY).required().asNumber().positive()).toThrow(
        `${TEST_KEY} must be a valid number`,
      );
    });
  });

  describe("negative", () => {
    it("returns a negative number", () => {
      process.env[TEST_KEY] = "-3";
      expect(getEnv(TEST_KEY).required().asNumber().negative()).toBe(-3);
    });

    it("throws for zero", () => {
      process.env[TEST_KEY] = "0";
      expect(() => getEnv(TEST_KEY).required().asNumber().negative()).toThrow(
        `${TEST_KEY} must be a negative number`,
      );
    });

    it("throws for a positive number", () => {
      process.env[TEST_KEY] = "5";
      expect(() => getEnv(TEST_KEY).required().asNumber().negative()).toThrow(
        `${TEST_KEY} must be a negative number`,
      );
    });

    it("throws for a non-numeric value", () => {
      process.env[TEST_KEY] = "not-a-number";
      expect(() => getEnv(TEST_KEY).required().asNumber().negative()).toThrow(
        `${TEST_KEY} must be a valid number`,
      );
    });
  });

  describe("asString", () => {
    it("returns the raw string value", () => {
      process.env[TEST_KEY] = "123";
      expect(getEnv(TEST_KEY).required().asString()).toBe("123");
    });
  });

  describe("asNumber", () => {
    it("parses a valid numeric string", () => {
      process.env[TEST_KEY] = "42";
      expect(getEnv(TEST_KEY).required().asNumber().positive()).toBe(42);
    });

    it("throws for a non-numeric value", () => {
      process.env[TEST_KEY] = "not-a-number";
      expect(() => getEnv(TEST_KEY).required().asNumber()).toThrow(
        `${TEST_KEY} must be a valid number`,
      );
    });
  });

  describe("asBool", () => {
    it.each(["true", "1", "TRUE", "True"])("accepts %s as true", (value) => {
      process.env[TEST_KEY] = value;
      expect(getEnv(TEST_KEY).required().asBool()).toBe(true);
    });

    it.each(["false", "0", "FALSE", "False"])("accepts %s as false", (value) => {
      process.env[TEST_KEY] = value;
      expect(getEnv(TEST_KEY).required().asBool()).toBe(false);
    });

    it('throws for any value other than "true"/"false"/"1"/"0"', () => {
      process.env[TEST_KEY] = "maybe";
      expect(() => getEnv(TEST_KEY).required().asBool()).toThrow(
        `${TEST_KEY} invalid string value. Acceptable string values: 'true', 'false', '0', '1'"`,
      );
    });
  });

  describe("asEnum", () => {
    it("returns the value when it is one of the choices", () => {
      process.env[TEST_KEY] = "beta";
      expect(
        getEnv(TEST_KEY).required().asEnum(["alpha", "beta"] as const),
      ).toBe("beta");
    });

    it("throws listing all choices for an invalid value", () => {
      process.env[TEST_KEY] = "gamma";
      expect(() =>
        getEnv(TEST_KEY).required().asEnum(["alpha", "beta"] as const),
      ).toThrow(`${TEST_KEY} must be one of: alpha, beta`);
    });
  });

  it("includes the variable key in every error message", () => {
    process.env[TEST_KEY] = "invalid";

    const attempts = [
      () => getEnv(TEST_KEY).required().asNumber(),
      () => getEnv(TEST_KEY).required().asBool(),
      () => getEnv(TEST_KEY).required().asEnum(["valid"] as const),
    ];

    for (const attempt of attempts) {
      expect(attempt).toThrow(TEST_KEY);
    }
  });
});
