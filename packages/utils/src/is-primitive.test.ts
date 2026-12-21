import { describe, expect, it } from "vitest";
import { isNoneEmptyPrimitive, isPrimitive } from "./is-primitive.ts";

describe("isPrimitive", () => {
  it.each(["text", 42, 0, true, false, null, undefined])(
    "returns true for %s",
    (val) => {
      expect(isPrimitive(val)).toBe(true);
    },
  );

  it.each([{}, [], new Date()])("returns false for an object-like value", (val) => {
    expect(isPrimitive(val)).toBe(false);
  });

  it("returns false for a function (functions are objects in JS)", () => {
    expect(isPrimitive(() => {})).toBe(false);
  });
});

describe("isNoneEmptyPrimitive", () => {
  it.each(["text", 42, 0, true, false])("returns true for %s", (val) => {
    expect(isNoneEmptyPrimitive(val)).toBe(true);
  });

  it.each([null, undefined])("returns false for %s", (val) => {
    expect(isNoneEmptyPrimitive(val)).toBe(false);
  });

  it.each([{}, [], new Date()])("returns false for an object-like value", (val) => {
    expect(isNoneEmptyPrimitive(val)).toBe(false);
  });
});
