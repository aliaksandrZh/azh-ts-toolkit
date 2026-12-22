import { describe, expect, it } from "vitest";
import { read } from "./read.ts";

const KEY = "TEST_OPTION";

describe("read", () => {
  describe("required", () => {
    it("throws when the option is missing", () => {
      expect(() => read({}, KEY).required().asString()).toThrow(
        `Missing required value: ${KEY}`,
      );
    });

    it("throws when the option is missing with custom error", () => {
      const customErrorMessage = "Custom error message";
      expect(() => read({}, KEY).required(customErrorMessage).asString()).toThrow(
       customErrorMessage,
      );
    });

    it("returns a validator when the option is present", () => {
      expect(read({ [KEY]: "value" }, KEY).required().asString()).toBe("value");
    });

    it("hands null over to the validators instead of treating it as missing", () => {
      expect(() => read({ [KEY]: null }, KEY).required().asString()).toThrow(
        `${KEY} must be a valid string`,
      );
      expect(() => read({ [KEY]: null }, KEY).required().nonEmpty().asString()).toThrow(
        `${KEY} must not be empty`,
      );
    });

    it("hands an empty string over to the validators instead of treating it as missing", () => {
      expect(() => read({ [KEY]: "" }, KEY).required().nonEmpty().asString()).toThrow(
        `${KEY} must not be empty`,
      );
    });
  });

  describe("default", () => {
    it("falls back when the option is missing", () => {
      expect(read({}, KEY).default("fallback").asString()).toBe("fallback");
    });

    it("uses the actual value when the option is present", () => {
      expect(read({ [KEY]: "actual" }, KEY).default("fallback").asString()).toBe("actual");
    });

    it("does not fall back on an empty string", () => {
      expect(() => read({ [KEY]: "" }, KEY).default(8080).asNumber()).toThrow(
        `${KEY} must be a valid number`,
      );
    });

    it("does not fall back on null", () => {
      expect(() => read({ [KEY]: null }, KEY).default(8080).asNumber()).toThrow(
        `${KEY} must be a valid number`,
      );
    });
  });

  it.each([["port", 8080], {}, []])("throws when the option is not a scalar (%s)", (value) => {
    expect(() => read({ [KEY]: value }, KEY).required().asString()).toThrow(
      `${KEY} must be a string, number or boolean`,
    );
    expect(() => read({ [KEY]: value }, KEY).default("fallback").asString()).toThrow(
      `${KEY} must be a string, number or boolean`,
    );
  });

  it("uses the key as the validator label", () => {
    expect(() => read({ [KEY]: "invalid" }, KEY).required().asNumber()).toThrow(
      `${KEY} must be a valid number`,
    );
  });

  it("chains a full extraction", () => {
    expect(read({ [KEY]: "5" }, KEY).required().asNumber().positive()).toBe(5);
  });
});
