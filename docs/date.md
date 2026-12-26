# Date and time

The `@aliaksandrzh/azh-ts-toolkit/date` entry point is a small, dependency-free date/time API inspired by Luxon's fluent `DateTime`, `Duration`, and `Interval` model.

It uses JavaScript `Date` for epoch-millisecond timestamps and the built-in `Intl.DateTimeFormat` implementation for named time zones and locale formatting. No third-party package or time-zone database is bundled.

## Installation and import

Install the toolkit as described in the [main README](../README.md), then import from the dedicated subpath:

```ts
import { DateTime, Duration, Interval } from "@aliaksandrzh/azh-ts-toolkit/date";
import type {
  DateTimeObject,
  DateTimeOptions,
  DateTimeUnit,
  DurationLike,
  DurationUnit,
} from "@aliaksandrzh/azh-ts-toolkit/date";
```

The date API is exposed through `/date`; it is not part of the package root export.

## Quick start

```ts
import { DateTime, Duration, Interval } from "@aliaksandrzh/azh-ts-toolkit/date";

const start = DateTime.fromObject(
  { year: 2026, month: 12, day: 26, hour: 15, minute: 30 },
  { zone: "Europe/Vilnius" },
);

const end = start.plus({ hours: 2 });
const event = Interval.fromDateTimes(start, end);

console.log(start.toISO());            // 2026-12-26T15:30:00+02:00
console.log(start.setZone("UTC").toISO());
console.log(event.length("minutes"));  // 120
```

## DateTime

A `DateTime` represents one absolute timestamp together with a time-zone identifier used to read and display its local calendar fields. Instances are immutable: methods return new instances.

### Creating DateTime values

| Method | Description |
| --- | --- |
| `DateTime.now(options?)` | Current time in the selected zone; defaults to the system zone |
| `DateTime.local(fields?, options?)` | Current local time, or the supplied local fields |
| `DateTime.utc(fields?)` | Current UTC time, or the supplied UTC fields |
| `DateTime.fromMillis(milliseconds, options?)` | Create from Unix epoch milliseconds |
| `DateTime.fromJSDate(date, options?)` | Create from a JavaScript `Date` |
| `DateTime.fromObject(fields, options?)` | Create from calendar and clock fields in a zone |
| `DateTime.fromISO(text, options?)` | Parse the supported ISO date/date-time forms |

`DateTimeObject` requires `year`. The remaining fields are optional and default to the first month/day or midnight:

```ts
interface DateTimeObject {
  year: number;
  month?: number;        // 1–12, defaults to 1
  day?: number;          // defaults to 1
  hour?: number;         // 0–23, defaults to 0
  minute?: number;       // 0–59, defaults to 0
  second?: number;       // 0–59, defaults to 0
  millisecond?: number;  // 0–999, defaults to 0
}
```

```ts
DateTime.utc({ year: 2026, month: 12, day: 26 });
DateTime.local({ year: 2026, month: 12, day: 26, hour: 9 });
DateTime.fromMillis(1798284600000, { zone: "UTC" });
DateTime.fromJSDate(new Date(), { zone: "Europe/Vilnius" });
DateTime.fromISO("2026-12-26T15:30:00+02:00", { zone: "UTC" });
```

### ISO parsing

The parser accepts a calendar date with an optional time, optional seconds and milliseconds, an optional UTC offset, and an optional bracketed time-zone identifier.

```ts
DateTime.fromISO("2026-12-26");
DateTime.fromISO("2026-12-26T15:30");
DateTime.fromISO("2026-12-26T15:30:45.123");
DateTime.fromISO("2026-12-26T15:30:00Z");
DateTime.fromISO("2026-12-26T15:30:00+02:00");
DateTime.fromISO("2026-12-26T15:30[Europe/Vilnius]");
DateTime.fromISO("2026-12-26T15:30:00+02:00[Europe/Vilnius]", {
  setZone: true,
});
```

When the input contains an explicit offset, that offset determines the instant. By default, the resulting `DateTime` is displayed in the system zone (or in `options.zone` when provided). With `setZone: true`, a bracketed IANA zone is used for display when present; otherwise the explicit offset is retained as a fixed-offset zone. When the input has no offset, its local fields are interpreted in `options.zone`, a bracketed zone, or the system zone, in that order.

For an input containing both a numeric offset and a bracketed named zone, the numeric offset is used to calculate the instant and the named zone is used for display when `setZone: true`. The current parser does not validate that the offset agrees with the named zone.

The parser supports millisecond precision (up to three fractional-second digits). It is not a general-purpose ISO 8601 parser; forms outside the examples and described grammar are rejected.

### Time zones

Pass a time-zone identifier using `options.zone`:

- `"local"` — the system's resolved IANA zone (the default).
- `"UTC"` — UTC.
- An IANA identifier such as `"Europe/Vilnius"`, `"America/New_York"`, or `"Asia/Tokyo"`.
- A fixed offset such as `"+02:00"`, `"-05:00"`, or `"+0530"`.

```ts
const vilnius = DateTime.now({ zone: "Europe/Vilnius" });
const utc = vilnius.setZone("UTC");
const tokyo = vilnius.setZone("Asia/Tokyo");

// Preserve displayed local clock fields instead of the instant.
const sameWallTime = vilnius.setZone("America/New_York", {
  keepLocalTime: true,
});
```

`setZone(zone)` preserves the absolute timestamp and changes only its local representation. With `keepLocalTime: true`, it preserves wall-clock fields and therefore changes the absolute timestamp.

Named-zone rules come from the runtime's `Intl`/ICU time-zone data. Results can therefore differ between environments with different time-zone database versions. Fixed-offset zones do not apply daylight-saving transitions.

### DST gaps and folds

When converting local fields into a named zone, a daylight-saving transition can make a local time nonexistent (a gap) or ambiguous (a fold). `fromObject` and `fromISO` accept a `disambiguation` option:

| Value | Behaviour |
| --- | --- |
| `"compatible"` | For a fold, choose the earlier occurrence; for a gap, move forward by the gap |
| `"earlier"` | Choose the earlier occurrence; for a gap, move backward by the gap |
| `"later"` | Choose the later occurrence; for a gap, move forward by the gap |
| `"reject"` | Throw `DateTimeError` for an ambiguous or nonexistent local time |

The default is `"compatible"`.

```ts
const repeatedTime = { year: 2024, month: 11, day: 3, hour: 1, minute: 30 };

const first = DateTime.fromObject(repeatedTime, {
  zone: "America/New_York",
  disambiguation: "earlier",
});
const second = DateTime.fromObject(repeatedTime, {
  zone: "America/New_York",
  disambiguation: "later",
});
```

### Reading fields

| Property | Meaning |
| --- | --- |
| `ts` | Unix timestamp in milliseconds |
| `zoneName` | Normalized zone identifier used by this instance |
| `year`, `month`, `day` | Local calendar date |
| `hour`, `minute`, `second`, `millisecond` | Local clock time |
| `weekday` | ISO weekday number: Monday = 1, Sunday = 7 |
| `offset` | UTC offset in minutes |
| `isInDST` | Whether the current offset is considered daylight time |

### Changing fields and arithmetic

`set(fields)` changes selected local fields while keeping unspecified fields:

```ts
const nextMeeting = value.set({ hour: 10, minute: 0 });
```

Use `plus` and `minus` for arithmetic. Supported units are `years`, `quarters`, `months`, `weeks`, `days`, `hours`, `minutes`, `seconds`, and `milliseconds`.

Calendar units (`years`, `quarters`, `months`, `weeks`, `days`) operate on local calendar fields. Elapsed units (`hours` and smaller) add a fixed amount of time to the timestamp.

```ts
const tomorrowAtSameLocalTime = value.plus({ days: 1 });
const oneElapsedDayLater = value.plus({ hours: 24 });

const previousMonth = value.minus({ months: 1 });
const nextQuarter = value.plus({ quarters: 1 });
```

A calendar day can contain 23 or 25 elapsed hours across DST transitions, while adding 24 hours always adds 24 hours to the timestamp.

### Boundaries and differences

`startOf(unit)` and `endOf(unit)` support `year`, `quarter`, `month`, `week`, `day`, `hour`, `minute`, `second`, and `millisecond`. Weeks start on Monday (ISO week convention). `endOf` returns the last millisecond in the selected unit.

```ts
value.startOf("month");
value.endOf("day");
value.startOf("week");
value.endOf("quarter");

const elapsed = value.diff(other, "hours");
```

`diff(other, unit)` returns a `Duration` representing the elapsed difference `this - other`. Its supported units are milliseconds, seconds, minutes, hours, days, and weeks.

### Formatting and conversion

| Method | Result |
| --- | --- |
| `toISO()` | ISO date-time with numeric offset |
| `toISODate()` | ISO calendar date |
| `toISOTime(options?)` | Local time, with offset by default |
| `toLocaleString(options?, locale?)` | Locale-aware string via `Intl.DateTimeFormat` |
| `toMillis()` | Unix timestamp in milliseconds |
| `toSeconds()` | Unix timestamp in seconds |
| `toUnixInteger()` | Integer Unix timestamp in seconds, rounded down |
| `toJSDate()` | JavaScript `Date` |

`toISO()` includes the numeric offset, not the IANA zone identifier. Keep `zoneName` separately when the zone identity is needed later.

```ts
value.toISO();
value.toISODate();
value.toISOTime({ includeOffset: false });
value.toLocaleString(
  { dateStyle: "medium", timeStyle: "short" },
  "en-GB",
);
value.toJSDate();
```

## Duration

A `Duration` stores values for years, quarters, months, weeks, days, hours, minutes, seconds, and milliseconds.

```ts
const meetingLength = Duration.fromObject({ hours: 1, minutes: 45 });
const longer = meetingLength.plus({ minutes: 15 });
const shorter = longer.minus({ minutes: 30 });
const negative = shorter.negate();
```

| Method | Description |
| --- | --- |
| `Duration.fromObject(values)` | Create from unit values |
| `Duration.fromMillis(milliseconds)` | Create a millisecond duration |
| `toObject()` | Return a copy of the unit values |
| `toMillis()` | Convert all units to milliseconds |
| `as(unit)` | Express the duration in another unit |
| `plus(other)`, `minus(other)` | Component-wise arithmetic |
| `negate()` | Negate every unit |

Duration conversion to milliseconds uses fixed approximations: 1 year = 365 days, 1 quarter = 90 days, 1 month = 30 days, and 1 week = 7 days. These conversions are not calendar arithmetic. Use `DateTime.plus` when adding calendar months or years to a date.

`Duration.plus` and `Duration.minus` combine corresponding unit fields; they do not normalize the result into larger or smaller units.

## Interval

An `Interval` represents a half-open range `[start, end)`: the start is included and the end is excluded.

```ts
const start = DateTime.fromISO("2026-12-26T09:00:00Z");
const end = start.plus({ hours: 2 });
const interval = Interval.fromDateTimes(start, end);

interval.contains(start); // true
interval.contains(end);   // false
interval.length("minutes"); // 120
```

Create intervals using `Interval.fromDateTimes(start, end)`, `Interval.before(end, duration)`, or `Interval.after(start, duration)`. The `before` and `after` factories accept a `Duration` instance.

| Method/property | Description |
| --- | --- |
| `isEmpty` | Whether start and end are equal |
| `contains(dateTime)` | Whether the timestamp belongs to the half-open interval |
| `isAfter(dateTime)`, `isBefore(dateTime)` | Compare the interval with a date-time |
| `overlaps(other)` | Whether two intervals overlap |
| `abutsStart(other)`, `abutsEnd(other)` | Whether interval boundaries touch |
| `intersection(other)` | Overlapping interval, or `null` |
| `union(other)` | Combined interval when ranges overlap or touch, otherwise `null` |
| `length(unit?)` | Elapsed length in the selected unit |
| `toDuration(unit?)` | Elapsed length as a `Duration` |
| `splitAt(...dateTimes)` | Split at interior timestamps |

The default length unit is milliseconds. Conversion to years, quarters, or months uses the same fixed approximations as `Duration`.

## Errors

Invalid input and unsupported operations throw `DateTimeError`, a `RangeError` subclass. Its `code` property identifies the failure:

- `INVALID_DATE`
- `INVALID_TIME`
- `INVALID_ZONE`
- `INVALID_DURATION`
- `INVALID_INTERVAL`
- `AMBIGUOUS_LOCAL_TIME`
- `NONEXISTENT_LOCAL_TIME`

## Scope and limitations

- Millisecond precision; sub-millisecond values are not represented.
- Gregorian calendar only.
- Supported local calendar years are 1 through 9999.
- IANA zone rules and locale data are supplied by the runtime's `Intl` implementation; no TZDB is bundled.
- Fixed-offset zones never apply daylight-saving rules.
- Duration conversion to milliseconds uses fixed approximations for years, quarters, and months.
- ISO parsing covers the documented forms, not every ISO 8601 representation.
- Leap seconds and recurrence rules are not supported.
