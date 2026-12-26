import { DateTimeError } from "./errors.ts";
import { Duration } from "./duration.ts";
import { offsetAt, normalizeZone, partsAt, resolveLocal, validateParts, isFixedZone, fixedOffsetMilliseconds } from "./zone.ts";
import type { DateTimeObject, DateTimeOptions, DateTimeUnit, Disambiguation, DurationLike } from "./types.ts";

const MILLISECONDS = {
  weeks: 7 * 86_400_000,
  days: 86_400_000,
  hours: 3_600_000,
  minutes: 60_000,
  seconds: 1_000,
  milliseconds: 1,
} as const;

const pad = (value: number, length = 2): string => String(value).padStart(length, "0");

const formatOffset = (milliseconds: number): string => {
  const sign = milliseconds < 0 ? "-" : "+";
  const absolute = Math.abs(milliseconds);
  const hours = Math.floor(absolute / 3_600_000);
  const minutes = Math.floor((absolute % 3_600_000) / 60_000);
  const seconds = Math.floor((absolute % 60_000) / 1_000);
  return sign + pad(hours) + ":" + pad(minutes) +
    (seconds ? ":" + pad(seconds) : "");
};

const createUtcTimestamp = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  millisecond: number,
): number => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, millisecond);
  return date.getTime();
};

const datePartAdd = (
  fields: ReturnType<typeof partsAt>,
  duration: DurationLike,
): ReturnType<typeof partsAt> => {
  const years = duration.years ?? 0;
  const quarters = duration.quarters ?? 0;
  const months = duration.months ?? 0;
  const weeks = duration.weeks ?? 0;
  const days = duration.days ?? 0;

  for (const [unit, amount] of Object.entries({ years, quarters, months, weeks, days })) {
    if (!Number.isSafeInteger(amount)) {
      throw new DateTimeError("INVALID_DURATION", unit + " must be a safe integer");
    }
  }

  const totalMonths = fields.year * 12 + fields.month - 1 +
    years * 12 + quarters * 3 + months;
  if (!Number.isSafeInteger(totalMonths)) {
    throw new DateTimeError("INVALID_DURATION", "Calendar duration is outside the supported range");
  }
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths - year * 12 + 1;
  if (year < 1 || year > 9999) {
    throw new DateTimeError("INVALID_DATE", "Date is outside the supported year range");
  }

  const lastDay = new Date(createUtcTimestamp(year, month + 1, 0, 0, 0, 0, 0)).getUTCDate();
  const day = Math.min(fields.day, lastDay);
  const result = new Date(createUtcTimestamp(year, month, day, fields.hour, fields.minute, fields.second, 0));
  const dayDelta = weeks * 7 + days;
  if (!Number.isSafeInteger(dayDelta)) {
    throw new DateTimeError("INVALID_DURATION", "Day duration is outside the supported range");
  }
  result.setUTCDate(result.getUTCDate() + dayDelta);
  return {
    year: result.getUTCFullYear(),
    month: result.getUTCMonth() + 1,
    day: result.getUTCDate(),
    hour: fields.hour,
    minute: fields.minute,
    second: fields.second,
  };
};

export class DateTime {
  private constructor(
    readonly ts: number,
    readonly zoneName: string,
  ) {
    if (!Number.isFinite(ts) || !Number.isInteger(ts) || !Number.isFinite(new Date(ts).getTime())) {
      throw new DateTimeError("INVALID_DATE", "Invalid timestamp");
    }
    Object.freeze(this);
  }

  static now(options: DateTimeOptions = {}): DateTime {
    return DateTime.fromMillis(Date.now(), options);
  }

  static local(fields?: DateTimeObject, options: Omit<DateTimeOptions, "zone"> = {}): DateTime {
    return fields
      ? DateTime.fromObject(fields, { ...options, zone: "local" })
      : DateTime.now({ zone: "local" });
  }

  static utc(fields?: DateTimeObject): DateTime {
    return fields
      ? DateTime.fromObject(fields, { zone: "UTC" })
      : DateTime.now({ zone: "UTC" });
  }

  static fromMillis(milliseconds: number, options: DateTimeOptions = {}): DateTime {
    return new DateTime(milliseconds, normalizeZone(options.zone));
  }

  static fromJSDate(date: Date, options: DateTimeOptions = {}): DateTime {
    const milliseconds = date.getTime();
    if (!Number.isFinite(milliseconds)) {
      throw new DateTimeError("INVALID_DATE", "Cannot create DateTime from an invalid Date");
    }
    return DateTime.fromMillis(milliseconds, options);
  }

  static fromObject(fields: DateTimeObject, options: DateTimeOptions = {}): DateTime {
    const zone = normalizeZone(options.zone);
    const validated = validateParts(fields);
    const millisecond = fields.millisecond ?? 0;
    const timestamp = resolveLocal(
      validated,
      millisecond,
      zone,
      options.disambiguation ?? "compatible",
    );
    return new DateTime(timestamp, zone);
  }

  static fromISO(text: string, options: DateTimeOptions = {}): DateTime {
    const match =
      /^([+-]?\d{4,6})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|z|[+-]\d{2}:\d{2})?)?(?:\[([^\]]+)\])?$/.exec(text);
    if (!match) {
      throw new DateTimeError("INVALID_DATE", "Invalid ISO date-time: " + text);
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4] ?? 0);
    const minute = Number(match[5] ?? 0);
    const second = Number(match[6] ?? 0);
    const millisecond = Number((match[7] ?? "").padEnd(3, "0") || 0);
    const fields = { year, month, day, hour, minute, second, millisecond };
    const validated = validateParts(fields);
    const offsetText = match[8];
    const parsedZone = match[9];
    const fixedZone = offsetText && offsetText.toUpperCase() !== "Z"
      ? normalizeZone(offsetText)
      : "UTC";

    if (offsetText) {
      const offset = offsetText.toUpperCase() === "Z"
        ? 0
        : fixedOffsetMilliseconds(fixedZone);
      const timestamp = createUtcTimestamp(
        validated.year,
        validated.month,
        validated.day,
        validated.hour,
        validated.minute,
        validated.second,
        millisecond,
      ) - offset;

      const zone = options.zone
        ? normalizeZone(options.zone)
        : options.setZone
          ? normalizeZone(parsedZone ?? fixedZone)
          : normalizeZone("local");
      return new DateTime(timestamp, zone);
    }

    const zone = normalizeZone(options.zone ?? parsedZone ?? "local");
    return DateTime.fromObject(fields, {
      zone,
      disambiguation: options.disambiguation,
    });
  }

  get year(): number { return partsAt(this.ts, this.zoneName).year; }
  get month(): number { return partsAt(this.ts, this.zoneName).month; }
  get day(): number { return partsAt(this.ts, this.zoneName).day; }
  get hour(): number { return partsAt(this.ts, this.zoneName).hour; }
  get minute(): number { return partsAt(this.ts, this.zoneName).minute; }
  get second(): number { return partsAt(this.ts, this.zoneName).second; }
  get millisecond(): number {
    return isFixedZone(this.zoneName)
      ? new Date(this.ts + fixedOffsetMilliseconds(this.zoneName)).getUTCMilliseconds()
      : new Date(this.ts).getUTCMilliseconds();
  }
  get weekday(): number {
    const date = new Date(createUtcTimestamp(this.year, this.month, this.day, 0, 0, 0, 0));
    return date.getUTCDay() || 7;
  }
  get offset(): number {
    return offsetAt(this.ts, this.zoneName) / 60_000;
  }
  get isInDST(): boolean {
    const jan = DateTime.fromObject({ year: this.year, month: 1, day: 1 }, { zone: this.zoneName });
    const jul = DateTime.fromObject({ year: this.year, month: 7, day: 1 }, { zone: this.zoneName });
    return this.offset > Math.min(jan.offset, jul.offset);
  }

  private setPreservingOffset(fields: DateTimeObject): DateTime {
    const earlier = DateTime.fromObject(fields, {
      zone: this.zoneName,
      disambiguation: "earlier",
    });
    if (earlier.offset === this.offset) return earlier;

    const later = DateTime.fromObject(fields, {
      zone: this.zoneName,
      disambiguation: "later",
    });
    return later.offset === this.offset ? later : earlier;
  }

  set(fields: Partial<DateTimeObject>, options: Pick<DateTimeOptions, "disambiguation"> = {}): DateTime {
    return DateTime.fromObject({
      year: fields.year ?? this.year,
      month: fields.month ?? this.month,
      day: fields.day ?? this.day,
      hour: fields.hour ?? this.hour,
      minute: fields.minute ?? this.minute,
      second: fields.second ?? this.second,
      millisecond: fields.millisecond ?? this.millisecond,
    }, { zone: this.zoneName, disambiguation: options.disambiguation ?? "compatible" });
  }

  setZone(zone: string, options: { keepLocalTime?: boolean; disambiguation?: Disambiguation } = {}): DateTime {
    const normalized = normalizeZone(zone);
    if (normalized === this.zoneName) return this;
    if (!options.keepLocalTime) return new DateTime(this.ts, normalized);
    return DateTime.fromObject({
      year: this.year,
      month: this.month,
      day: this.day,
      hour: this.hour,
      minute: this.minute,
      second: this.second,
      millisecond: this.millisecond,
    }, { zone: normalized, disambiguation: options.disambiguation ?? "compatible" });
  }

  plus(duration: DurationLike | Duration): DateTime {
    const value = duration instanceof Duration ? duration.toObject() : duration;
    const fields = partsAt(this.ts, this.zoneName);
    const hasCalendar = (value.years ?? 0) !== 0 ||
      (value.quarters ?? 0) !== 0 ||
      (value.months ?? 0) !== 0 ||
      (value.weeks ?? 0) !== 0 ||
      (value.days ?? 0) !== 0;

    let timestamp = this.ts;
    if (hasCalendar) {
      const target = datePartAdd(fields, value);
      timestamp = resolveLocal(target, this.millisecond, this.zoneName, "compatible");
    }

    const elapsed = [
      ["hours", value.hours ?? 0, MILLISECONDS.hours],
      ["minutes", value.minutes ?? 0, MILLISECONDS.minutes],
      ["seconds", value.seconds ?? 0, MILLISECONDS.seconds],
      ["milliseconds", value.milliseconds ?? 0, MILLISECONDS.milliseconds],
    ] as const;
    for (const [unit, amount, multiplier] of elapsed) {
      if (!Number.isFinite(amount)) {
        throw new DateTimeError("INVALID_DURATION", unit + " must be finite");
      }
      timestamp += amount * multiplier;
    }
    return new DateTime(timestamp, this.zoneName);
  }

  minus(duration: DurationLike | Duration): DateTime {
    const value = duration instanceof Duration ? duration.toObject() : duration;
    return this.plus(Object.fromEntries(
      Object.entries(value).map(([key, amount]) => [key, -(amount ?? 0)]),
    ) as DurationLike);
  }

  startOf(unit: DateTimeUnit): DateTime {
    const fields: DateTimeObject = {
      year: this.year,
      month: this.month,
      day: this.day,
      hour: this.hour,
      minute: this.minute,
      second: this.second,
      millisecond: this.millisecond,
    };

    switch (unit) {
      case "year":
        fields.month = 1;
        fields.day = 1;
        fields.hour = 0;
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        break;
      case "quarter":
        fields.month = Math.floor((this.month - 1) / 3) * 3 + 1;
        fields.day = 1;
        fields.hour = 0;
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        break;
      case "month":
        fields.day = 1;
        fields.hour = 0;
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        break;
      case "week":
        fields.hour = 0;
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        return this.set(fields).plus({ days: 1 - this.weekday });
      case "day":
        fields.hour = 0;
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        break;
      case "hour":
        fields.minute = 0;
        fields.second = 0;
        fields.millisecond = 0;
        return this.setPreservingOffset(fields);
      case "minute":
        fields.second = 0;
        fields.millisecond = 0;
        return this.setPreservingOffset(fields);
      case "second":
        return new DateTime(this.ts - this.millisecond, this.zoneName);
      case "millisecond":
        return this;
    }
    return this.set(fields);
  }

  endOf(unit: DateTimeUnit): DateTime {
    if (unit === "hour" || unit === "minute") {
      const fields: DateTimeObject = {
        year: this.year,
        month: this.month,
        day: this.day,
        hour: this.hour,
        minute: unit === "hour" ? 59 : this.minute,
        second: 59,
        millisecond: 999,
      };
      return this.setPreservingOffset(fields);
    }
    if (unit === "second") {
      return new DateTime(this.ts - this.millisecond + 999, this.zoneName);
    }
    if (unit === "millisecond") return this;

    const next = this.startOf(unit).plus({
      years: unit === "year" ? 1 : 0,
      quarters: unit === "quarter" ? 1 : 0,
      months: unit === "month" ? 1 : 0,
      weeks: unit === "week" ? 1 : 0,
      days: unit === "day" ? 1 : 0,
    });
    return next.minus({ milliseconds: 1 });
  }

  diff(other: DateTime, unit: "milliseconds" | "seconds" | "minutes" | "hours" | "days" | "weeks" = "milliseconds"): Duration {
    return Duration.fromObject({ [unit]: (this.ts - other.ts) / MILLISECONDS[unit] });
  }

  toMillis(): number { return this.ts; }
  toSeconds(): number { return this.ts / 1000; }
  toUnixInteger(): number { return Math.floor(this.ts / 1000); }
  toJSDate(): Date { return new Date(this.ts); }

  toISODate(): string {
    return pad(this.year, 4) + "-" + pad(this.month) + "-" + pad(this.day);
  }

  toISOTime(options: { includeOffset?: boolean } = {}): string {
    const time = pad(this.hour) + ":" + pad(this.minute) + ":" + pad(this.second) +
      (this.millisecond ? "." + pad(this.millisecond, 3) : "");
    return options.includeOffset === false ? time : time + formatOffset(offsetAt(this.ts, this.zoneName));
  }

  toISO(): string { return this.toISODate() + "T" + this.toISOTime(); }

  toLocaleString(options: Intl.DateTimeFormatOptions = {}, locale?: string): string {
    const fixed = isFixedZone(this.zoneName);
    const date = new Date(fixed ? this.ts + fixedOffsetMilliseconds(this.zoneName) : this.ts);
    return new Intl.DateTimeFormat(locale, {
      ...options,
      timeZone: fixed ? "UTC" : this.zoneName,
    }).format(date);
  }

  toString(): string { return this.toISO(); }

  equals(other: DateTime): boolean {
    return this.ts === other.ts && this.zoneName === other.zoneName;
  }
}
