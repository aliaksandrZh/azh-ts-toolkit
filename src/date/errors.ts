export type DateTimeErrorCode =
  | "INVALID_DATE"
  | "INVALID_TIME"
  | "INVALID_ZONE"
  | "INVALID_DURATION"
  | "INVALID_INTERVAL"
  | "AMBIGUOUS_LOCAL_TIME"
  | "NONEXISTENT_LOCAL_TIME";

export class DateTimeError extends RangeError {
  constructor(readonly code: DateTimeErrorCode, message: string) {
    super(message);
    this.name = "DateTimeError";
  }
}
