import { describe, expect, it } from "vitest";
import { resolveDate } from "./date.ts";

describe("resolveDate", () => {
  it("returns null for null", () => {
    expect(resolveDate(null)).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(resolveDate("")).toBeNull();
  });

  it("returns the same Date instance unchanged", () => {
    const date = new Date("2025-01-01T00:00:00.000Z");
    expect(resolveDate(date)).toBe(date);
  });

  it("converts an ISO date string to a Date", () => {
    const iso = "2025-01-01T12:30:00.000Z";
    expect(resolveDate(iso)).toEqual(new Date(iso));
  });

  it("returns null for an invalid date string", () => {
    expect(resolveDate("not-a-date")).toBeNull();
  });
});
