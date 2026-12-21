import { describe, expect, it } from "vitest";
import { validate, validateSafe } from "./validate.ts";

describe("validate", () => {
  describe("nonEmpty", () => {
    it("accepts non-empty primitives", () => {
      expect(validate("x").nonEmpty().asString()).toBe("x");
      expect(validate(1).nonEmpty().asNumber().positive()).toBe(1);
      expect(validate(true).nonEmpty().asBool()).toBe(true);
    });

    it.each([undefined, null, ""])("rejects %s", (value) => {
      expect(() => validate(value).nonEmpty().asString()).toThrow(
        "value must not be empty",
      );
    });

    it("includes the label in the error", () => {
      expect(() => validate("", "PORT").nonEmpty().asString()).toThrow(
        "PORT must not be empty",
      );
    });
  });

  describe("asString", () => {
    it("coerces primitives to string", () => {
      expect(validate("abc").asString()).toBe("abc");
      expect(validate(5).asString()).toBe("5");
      expect(validate(true).asString()).toBe("true");
    });

    it.each([undefined, null])("throws for %s", (value) => {
      expect(() => validate(value).asString()).toThrow("value must be a valid string");
    });
  });

  describe("asNumber", () => {
    it("coerces a numeric string", () => {
      expect(validate("42").asNumber().positive()).toBe(42);
      expect(validate(42).asNumber().positive()).toBe(42);
      expect(validate("0.25").asNumber().positive()).toBe(0.25);
    });

    it.each([undefined, null, "", "not-a-number"])("throws for %s", (value) => {
      expect(() => validate(value).asNumber()).toThrow("value must be a valid number");
    });
  });

  describe("asNumber().positive", () => {
    it("returns a positive number", () => {
      expect(validate("5").asNumber().positive()).toBe(5);
    });

    it.each(["0", "-3"])("throws for %s", (value) => {
      expect(() => validate(value).asNumber().positive()).toThrow(
        "value must be a positive number",
      );
    });
  });

  describe("asNumber().negative", () => {
    it("returns a negative number", () => {
      expect(validate("-3").asNumber().negative()).toBe(-3);
    });

    it.each(["0", "5"])("throws for %s", (value) => {
      expect(() => validate(value).asNumber().negative()).toThrow(
        "value must be a negative number",
      );
    });
  });

  describe("asBool", () => {
    it("passes booleans through", () => {
      expect(validate(true).asBool()).toBe(true);
      expect(validate(false).asBool()).toBe(false);
    });

    it.each(["true", "1", "TRUE", "True", 1])("coerces %s to true", (value) => {
      expect(validate(value).asBool()).toBe(true);
    });

    it.each(["false", "0", "FALSE", "False", 0])("coerces %s to false", (value) => {
      expect(validate(value).asBool()).toBe(false);
    });

    it('throws for a string other than "true"/"false"/"1"/"0"', () => {
      expect(() => validate("maybe").asBool()).toThrow(
        "value must be a valid boolean. Acceptable string values: 'true', 'false', '0', '1'",
      );
    });

    it.each([undefined, null])("throws for %s", (value) => {
      expect(() => validate(value).asBool()).toThrow("value must be a valid boolean");
    });
  });

  describe("asEnum", () => {
    it("returns the value when it is one of the choices", () => {
      expect(validate("beta").asEnum(["alpha", "beta"] as const)).toBe("beta");
    });

    it("throws listing all choices for an invalid value", () => {
      expect(() => validate("gamma").asEnum(["alpha", "beta"] as const)).toThrow(
        "value must be one of: alpha, beta",
      );
    });
  });

  it("includes the label in every error message", () => {
    const attempts = [
      () => validate("invalid", "PORT").asNumber(),
      () => validate("invalid", "PORT").asBool(),
      () => validate("invalid", "PORT").asEnum(["valid"] as const),
    ];

    for (const attempt of attempts) {
      expect(attempt).toThrow("PORT");
    }
  });
});

describe("validateSafe", () => {
  it("returns parsed values on success", () => {
    expect(validateSafe("5").asNumber().positive()).toBe(5);
    expect(validateSafe("true").asBool()).toBe(true);
    expect(validateSafe("beta").asEnum(["alpha", "beta"] as const)).toBe("beta");
    expect(validateSafe("x").nonEmpty().asString()).toBe("x");
  });

  it("returns null instead of throwing on failure", () => {
    expect(validateSafe("x").asNumber().positive()).toBeNull();
    expect(validateSafe("0").asNumber().positive()).toBeNull();
    expect(validateSafe("x").asNumber().negative()).toBeNull();
    expect(validateSafe("maybe").asBool()).toBeNull();
    expect(validateSafe("gamma").asEnum(["alpha", "beta"] as const)).toBeNull();
    expect(validateSafe(null).asString()).toBeNull();
  });

  it("never throws", () => {
    const attempts = [
      () => validateSafe(undefined).nonEmpty().asString(),
      () => validateSafe("").nonEmpty().asString(),
      () => validateSafe("x").asNumber().positive(),
      () => validateSafe("x").asBool(),
      () => validateSafe("x").asEnum(["valid"] as const),
    ];

    for (const attempt of attempts) {
      expect(attempt).not.toThrow();
    }
  });

  it("continues the chain with null after a failed check", () => {
    expect(validateSafe("").nonEmpty().asString()).toBeNull();
    expect(validateSafe("").nonEmpty().asNumber().positive()).toBeNull();
    expect(validateSafe("").nonEmpty().asBool()).toBeNull();
  });
});
