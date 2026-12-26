import { DateTimeError } from "./errors.ts";
import { DateTime } from "./datetime.ts";
import { Duration } from "./duration.ts";
import type { DurationUnit } from "./types.ts";

export class Interval {
  private constructor(
    readonly start: DateTime,
    readonly end: DateTime,
  ) {
    if (start.ts > end.ts) {
      throw new DateTimeError("INVALID_INTERVAL", "Interval end must not precede its start");
    }
    Object.freeze(this);
  }

  static fromDateTimes(start: DateTime, end: DateTime): Interval {
    return new Interval(start, end);
  }

  static before(end: DateTime, duration: Duration): Interval {
    return new Interval(end.minus(duration.toObject()), end);
  }

  static after(start: DateTime, duration: Duration): Interval {
    return new Interval(start, start.plus(duration.toObject()));
  }

  get isEmpty(): boolean { return this.start.ts === this.end.ts; }
  get isValid(): boolean { return true; }

  contains(dateTime: DateTime): boolean {
    return dateTime.ts >= this.start.ts && dateTime.ts < this.end.ts;
  }

  isAfter(dateTime: DateTime): boolean { return this.start.ts > dateTime.ts; }
  isBefore(dateTime: DateTime): boolean { return this.end.ts <= dateTime.ts; }

  overlaps(other: Interval): boolean {
    return this.start.ts < other.end.ts && other.start.ts < this.end.ts;
  }

  abutsStart(other: Interval): boolean { return this.end.ts === other.start.ts; }
  abutsEnd(other: Interval): boolean { return this.start.ts === other.end.ts; }

  intersection(other: Interval): Interval | null {
    const start = this.start.ts >= other.start.ts ? this.start : other.start;
    const end = this.end.ts <= other.end.ts ? this.end : other.end;
    return start.ts < end.ts ? new Interval(start, end) : null;
  }

  union(other: Interval): Interval | null {
    if (!this.overlaps(other) && !this.abutsStart(other) && !this.abutsEnd(other)) {
      return null;
    }
    const start = this.start.ts <= other.start.ts ? this.start : other.start;
    const end = this.end.ts >= other.end.ts ? this.end : other.end;
    return new Interval(start, end);
  }

  length(unit: DurationUnit = "milliseconds"): number {
    return Duration.fromMillis(this.end.ts - this.start.ts).as(unit);
  }

  toDuration(unit: DurationUnit = "milliseconds"): Duration {
    return Duration.fromObject({ [unit]: this.length(unit) });
  }

  splitAt(...dates: DateTime[]): Interval[] {
    const points = dates
      .map(date => date.ts)
      .filter(ts => ts > this.start.ts && ts < this.end.ts)
      .sort((a, b) => a - b);
    const unique = [...new Set(points)];
    const boundaries = [
      this.start,
      ...unique.map(ts => DateTime.fromMillis(ts, { zone: this.start.zoneName })),
      this.end,
    ];
    return boundaries.slice(1).map((end, index) =>
      new Interval(boundaries[index], end),
    );
  }
}
