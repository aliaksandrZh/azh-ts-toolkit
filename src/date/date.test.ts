import { describe, expect, it } from "vitest";
import { DateTime, DateTimeError, Duration, Interval } from "./index.ts";

describe("DateTime", () => {
  it("creates and formats a date-time in a named zone", () => {
    const value = DateTime.fromObject(
      { year: 2026, month: 12, day: 26, hour: 15, minute: 30 },
      { zone: "Europe/Vilnius" },
    );
    expect(value.toISO()).toBe("2026-12-26T15:30:00+02:00");
    expect(value.offset).toBe(120);
  });

  it("parses an ISO instant and converts it to the requested zone", () => {
    const value = DateTime.fromISO("2026-12-26T15:30:00+02:00", { zone: "UTC" });
    expect(value.toISO()).toBe("2026-12-26T13:30:00+00:00");
  });

  it("keeps the parsed zone when requested", () => {
    const value = DateTime.fromISO("2026-12-26T15:30:00+02:00", { setZone: true });
    expect(value.zoneName).toBe("+02:00");
  });

  it("supports changing a zone while preserving the instant", () => {
    const value = DateTime.fromISO("2026-12-26T13:30:00Z", { zone: "UTC" });
    const tokyo = value.setZone("Asia/Tokyo");
    expect(tokyo.toMillis()).toBe(value.toMillis());
    expect(tokyo.toISO()).toBe("2026-12-26T22:30:00+09:00");
  });

  it("can change a zone while preserving local clock fields", () => {
    const value = DateTime.fromISO("2026-12-26T13:30:00Z", { zone: "UTC" });
    expect(value.setZone("Europe/Vilnius", { keepLocalTime: true }).toISO())
      .toBe("2026-12-26T13:30:00+02:00");
  });

  it("distinguishes calendar days from elapsed hours over DST", () => {
    const start = DateTime.fromObject(
      { year: 2024, month: 3, day: 9, hour: 12 },
      { zone: "America/New_York" },
    );
    expect(start.plus({ days: 1 }).toISO()).toBe("2024-03-10T12:00:00-04:00");
    expect(start.plus({ hours: 24 }).toISO()).toBe("2024-03-10T13:00:00-04:00");
  });

  it("resolves a repeated local time according to disambiguation", () => {
    const fields = { year: 2024, month: 11, day: 3, hour: 1, minute: 30 };
    expect(() => DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "reject",
    })).toThrowError(DateTimeError);

    expect(DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "earlier",
    }).toISO()).toBe("2024-11-03T01:30:00-04:00");

    expect(DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "later",
    }).toISO()).toBe("2024-11-03T01:30:00-05:00");
  });

  it("resolves a nonexistent local time across a DST gap", () => {
    const fields = { year: 2024, month: 3, day: 10, hour: 2, minute: 30 };
    expect(() => DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "reject",
    })).toThrowError(DateTimeError);

    expect(DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "earlier",
    }).toISO()).toBe("2024-03-10T01:30:00-05:00");

    expect(DateTime.fromObject(fields, {
      zone: "America/New_York",
      disambiguation: "later",
    }).toISO()).toBe("2024-03-10T03:30:00-04:00");
  });

  it("preserves the correct instance of a repeated hour in startOf/endOf", () => {
    const earlier = DateTime.fromISO("2024-11-03T01:30:00-04:00", {
      zone: "America/New_York",
    });
    const later = DateTime.fromISO("2024-11-03T01:30:00-05:00", {
      zone: "America/New_York",
    });

    expect(earlier.startOf("hour").toISO()).toBe("2024-11-03T01:00:00-04:00");
    expect(later.startOf("hour").toISO()).toBe("2024-11-03T01:00:00-05:00");
    expect(earlier.endOf("hour").toISO()).toBe("2024-11-03T01:59:59.999-04:00");
    expect(later.endOf("hour").toISO()).toBe("2024-11-03T01:59:59.999-05:00");
  });

  it("supports startOf and endOf including ISO weeks", () => {
    const value = DateTime.fromISO("2026-12-26T15:30:45.123Z", { zone: "UTC" });
    expect(value.startOf("week").toISO()).toBe("2026-12-21T00:00:00+00:00");
    expect(value.endOf("day").toISO()).toBe("2026-12-26T23:59:59.999+00:00");
  });

  it("supports fixed offsets without requiring a named zone", () => {
    const value = DateTime.fromObject(
      { year: 2026, month: 1, day: 1, hour: 12 },
      { zone: "+05:30" },
    );
    expect(value.toISO()).toBe("2026-01-01T12:00:00+05:30");
  });

  it("rejects invalid dates and zones", () => {
    expect(() => DateTime.fromObject({ year: 2023, month: 2, day: 29 }, { zone: "UTC" }))
      .toThrowError(DateTimeError);
    expect(() => DateTime.now({ zone: "Mars/Olympus_Mons" })).toThrowError(DateTimeError);
  });

  it("converts to and from JavaScript Date", () => {
    const date = new Date("2026-01-01T00:00:00.123Z");
    expect(DateTime.fromJSDate(date, { zone: "UTC" }).toJSDate()).toEqual(date);
  });
});

describe("Duration", () => {
  it("converts and combines durations", () => {
    const duration = Duration.fromObject({ hours: 2, minutes: 30 });
    expect(duration.toMillis()).toBe(9_000_000);
    expect(duration.plus({ minutes: 30 }).as("hours")).toBe(3);
  });

  it("rejects non-finite values", () => {
    expect(() => Duration.fromObject({ days: Number.NaN })).toThrowError(DateTimeError);
  });
});

describe("Interval", () => {
  it("uses a half-open range", () => {
    const start = DateTime.fromISO("2026-01-01T00:00:00Z", { zone: "UTC" });
    const end = start.plus({ days: 1 });
    const interval = Interval.fromDateTimes(start, end);
    expect(interval.contains(start)).toBe(true);
    expect(interval.contains(end)).toBe(false);
    expect(interval.length("hours")).toBe(24);
  });

  it("supports overlap, intersection, union and splitting", () => {
    const start = DateTime.fromISO("2026-01-01T00:00:00Z", { zone: "UTC" });
    const middle = start.plus({ days: 1 });
    const end = start.plus({ days: 3 });
    const one = Interval.fromDateTimes(start, middle);
    const two = Interval.fromDateTimes(middle, end);

    expect(one.overlaps(two)).toBe(false);
    expect(one.abutsStart(two)).toBe(true);
    expect(one.union(two)?.length("days")).toBe(3);
    expect(Interval.fromDateTimes(start, end).splitAt(middle)).toHaveLength(2);
  });
});
