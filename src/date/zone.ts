import { DateTimeError } from "./errors.ts";
import type { DateTimeObject, Disambiguation } from "./types.ts";

const FIXED_OFFSET = /^([+-])(\d{2}):?(\d{2})$/;

export interface ZoneParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const utcMilliseconds = (parts: ZoneParts): number => {
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCHours(parts.hour, parts.minute, parts.second, 0);
  return date.getTime();
};

export const validateParts = (parts: DateTimeObject): ZoneParts => {
  const result: ZoneParts = {
    year: parts.year,
    month: parts.month ?? 1,
    day: parts.day ?? 1,
    hour: parts.hour ?? 0,
    minute: parts.minute ?? 0,
    second: parts.second ?? 0,
  };
  const millisecond = parts.millisecond ?? 0;

  if (
    !Number.isInteger(result.year) || result.year < 1 || result.year > 9999 ||
    !Number.isInteger(result.month) || result.month < 1 || result.month > 12 ||
    !Number.isInteger(result.day) || result.day < 1 ||
    !Number.isInteger(result.hour) || result.hour < 0 || result.hour > 23 ||
    !Number.isInteger(result.minute) || result.minute < 0 || result.minute > 59 ||
    !Number.isInteger(result.second) || result.second < 0 || result.second > 59 ||
    !Number.isInteger(millisecond) || millisecond < 0 || millisecond > 999
  ) {
    throw new DateTimeError("INVALID_DATE", "Invalid date-time fields");
  }

  const check = new Date(utcMilliseconds(result));
  if (
    check.getUTCFullYear() !== result.year ||
    check.getUTCMonth() + 1 !== result.month ||
    check.getUTCDate() !== result.day
  ) {
    throw new DateTimeError("INVALID_DATE", "Invalid calendar date");
  }
  return result;
};

export const normalizeZone = (zone = "local"): string => {
  if (zone.toLowerCase() === "utc" || zone.toLowerCase() === "etc/utc" || zone === "Z") {
    return "UTC";
  }
  if (zone === "local") {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  }

  const offset = FIXED_OFFSET.exec(zone);
  if (offset) {
    const hours = Number(offset[2]);
    const minutes = Number(offset[3]);
    if (hours > 23 || minutes > 59) {
      throw new DateTimeError("INVALID_ZONE", "Invalid fixed UTC offset: " + zone);
    }
    const sign = offset[1] === "-" ? "-" : "+";
    return sign + String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
  } catch {
    throw new DateTimeError("INVALID_ZONE", "Unknown time zone: " + zone);
  }
  return zone;
};

export const isFixedZone = (zone: string): boolean => FIXED_OFFSET.test(zone);

export const fixedOffsetMilliseconds = (zone: string): number => {
  const match = FIXED_OFFSET.exec(zone);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return (match[1] === "-" ? -1 : 1) * minutes * 60_000;
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const formatter = (zone: string): Intl.DateTimeFormat => {
  let result = formatterCache.get(zone);
  if (!result) {
    result = new Intl.DateTimeFormat("en-CA-u-ca-iso8601-nu-latn", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatterCache.set(zone, result);
  }
  return result;
};

export const partsAt = (timestamp: number, zone: string): ZoneParts => {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) {
    throw new DateTimeError("INVALID_DATE", "Timestamp is outside the JavaScript Date range");
  }

  if (isFixedZone(zone)) {
    const shifted = new Date(timestamp + fixedOffsetMilliseconds(zone));
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
      second: shifted.getUTCSeconds(),
    };
  }

  const values: Record<string, number> = {};
  for (const part of formatter(zone).formatToParts(date)) {
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
};

export const offsetAt = (timestamp: number, zone: string): number => {
  if (isFixedZone(zone)) return fixedOffsetMilliseconds(zone);
  const parts = partsAt(timestamp, zone);
  return utcMilliseconds(parts) - Math.floor(timestamp / 1000) * 1000;
};

export const localEpoch = (parts: ZoneParts, millisecond = 0): number =>
  utcMilliseconds(parts) + millisecond;

export const resolveLocal = (
  parts: ZoneParts,
  millisecond: number,
  zone: string,
  disambiguation: Disambiguation = "compatible",
): number => {
  const local = localEpoch(parts, millisecond);
  if (isFixedZone(zone)) return local - fixedOffsetMilliseconds(zone);

  const offsets = new Set<number>();
  for (let hours = -48; hours <= 48; hours += 3) {
    offsets.add(offsetAt(local + hours * 3_600_000, zone));
  }

  const possible: number[] = [];
  for (const offset of offsets) {
    const candidate = local - offset;
    if (offsetAt(candidate, zone) !== offset) continue;
    const candidateParts = partsAt(candidate, zone);
    if (
      candidateParts.year === parts.year &&
      candidateParts.month === parts.month &&
      candidateParts.day === parts.day &&
      candidateParts.hour === parts.hour &&
      candidateParts.minute === parts.minute &&
      candidateParts.second === parts.second &&
      new Date(candidate).getUTCMilliseconds() === millisecond
    ) {
      possible.push(candidate);
    }
  }

  const sorted = [...new Set(possible)].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  if (sorted.length > 1) {
    if (disambiguation === "reject") {
      throw new DateTimeError("AMBIGUOUS_LOCAL_TIME", "Local time occurs twice in " + zone);
    }
    return disambiguation === "later" ? sorted[sorted.length - 1] : sorted[0];
  }

  if (disambiguation === "reject") {
    throw new DateTimeError("NONEXISTENT_LOCAL_TIME", "Local time does not exist in " + zone);
  }

  const before: Array<{ instant: number; local: number }> = [];
  const after: Array<{ instant: number; local: number }> = [];
  for (const offset of offsets) {
    const instant = local - offset;
    const actual = partsAt(instant, zone);
    const actualLocal = localEpoch(actual, new Date(instant).getUTCMilliseconds());
    if (actualLocal < local) before.push({ instant, local: actualLocal });
    if (actualLocal > local) after.push({ instant, local: actualLocal });
  }

  if (disambiguation === "earlier" && before.length) {
    before.sort((a, b) => b.local - a.local);
    return before[0].instant;
  }
  if ((disambiguation === "later" || disambiguation === "compatible") && after.length) {
    after.sort((a, b) => a.local - b.local);
    return after[0].instant;
  }
  throw new DateTimeError("NONEXISTENT_LOCAL_TIME", "Cannot resolve local time in " + zone);
};
