export type Disambiguation = "earlier" | "later" | "compatible" | "reject";

export type DateTimeUnit =
  | "year"
  | "quarter"
  | "month"
  | "week"
  | "day"
  | "hour"
  | "minute"
  | "second"
  | "millisecond";

export type DurationUnit =
  | "years"
  | "quarters"
  | "months"
  | "weeks"
  | "days"
  | "hours"
  | "minutes"
  | "seconds"
  | "milliseconds";

export interface DateTimeObject {
  year: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
}

export type DateTimeInput = DateTimeObject & Partial<Pick<DateTimeObject,
  "year" | "month" | "day" | "hour" | "minute" | "second" | "millisecond">>;

export interface DateTimeOptions {
  zone?: string;
  /** Keep the offset or named zone parsed from an ISO string. */
  setZone?: boolean;
  disambiguation?: Disambiguation;
}

export interface DurationObject {
  years?: number;
  quarters?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

export type DurationLike = DurationObject;
