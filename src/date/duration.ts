import { DateTimeError } from "./errors.ts";
import type { DurationLike, DurationUnit } from "./types.ts";

const TO_MILLISECONDS: Record<DurationUnit, number> = {
  years: 365 * 86_400_000,
  quarters: 90 * 86_400_000,
  months: 30 * 86_400_000,
  weeks: 7 * 86_400_000,
  days: 86_400_000,
  hours: 3_600_000,
  minutes: 60_000,
  seconds: 1_000,
  milliseconds: 1,
};

const UNITS: DurationUnit[] = [
  "years", "quarters", "months", "weeks", "days",
  "hours", "minutes", "seconds", "milliseconds",
];

export class Duration {
  private constructor(private readonly values: Required<DurationLike>) {
    Object.freeze(this.values);
    Object.freeze(this);
  }

  static fromObject(value: DurationLike): Duration {
    const result = {} as Required<DurationLike>;
    for (const unit of UNITS) {
      const amount = value[unit] ?? 0;
      if (!Number.isFinite(amount)) {
        throw new DateTimeError("INVALID_DURATION", unit + " must be finite");
      }
      result[unit] = amount;
    }
    return new Duration(result);
  }

  static fromMillis(milliseconds: number): Duration {
    if (!Number.isFinite(milliseconds)) {
      throw new DateTimeError("INVALID_DURATION", "Duration milliseconds must be finite");
    }
    return Duration.fromObject({ milliseconds });
  }

  static fromDurationLike(value: DurationLike | Duration): Duration {
    return value instanceof Duration ? value : Duration.fromObject(value);
  }

  get years(): number { return this.values.years; }
  get quarters(): number { return this.values.quarters; }
  get months(): number { return this.values.months; }
  get weeks(): number { return this.values.weeks; }
  get days(): number { return this.values.days; }
  get hours(): number { return this.values.hours; }
  get minutes(): number { return this.values.minutes; }
  get seconds(): number { return this.values.seconds; }
  get milliseconds(): number { return this.values.milliseconds; }

  toObject(): Required<DurationLike> {
    return { ...this.values };
  }

  toMillis(): number {
    return UNITS.reduce(
      (total, unit) => total + this.values[unit] * TO_MILLISECONDS[unit],
      0,
    );
  }

  as(unit: DurationUnit): number {
    return this.toMillis() / TO_MILLISECONDS[unit];
  }

  plus(other: DurationLike | Duration): Duration {
    const value = Duration.fromDurationLike(other).values;
    const sum = {} as Required<DurationLike>;
    for (const unit of UNITS) sum[unit] = this.values[unit] + value[unit];
    return new Duration(sum);
  }

  minus(other: DurationLike | Duration): Duration {
    const value = Duration.fromDurationLike(other).values;
    const difference = {} as Required<DurationLike>;
    for (const unit of UNITS) difference[unit] = this.values[unit] - value[unit];
    return new Duration(difference);
  }

  negate(): Duration {
    const result = {} as Required<DurationLike>;
    for (const unit of UNITS) result[unit] = -this.values[unit];
    return new Duration(result);
  }
}
