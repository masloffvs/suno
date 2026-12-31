export type JobStatus =
  | "queued"
  | "running"
  | "success"
  | "failed"
  | "cancelled";

/** One run of a job: plain data, as a backend would send it. */
export type JobRun = {
  id: string;
  status: JobStatus;
  /** Milliseconds since 1970. For a queued run, when it was queued. */
  startedAt: number;
  /** Of a finished run. A running one is counted from `startedAt`. */
  durationMs?: number;
  /** What the server answered; a long one opens up. */
  error?: string;
  /** A short remark, such as «manual» or «1 200 rows». */
  note?: string;
};

/** «840 ms», «12.4 sec», «3 min 5 sec», «2 hr 10 min», cut and not rounded. */
export function formatRunDuration(
  ms: number,
  number: (value: number, options?: Intl.NumberFormatOptions) => string,
) {
  const unit = (value: number, name: string) =>
    number(value, {
      style: "unit",
      unit: name,
      maximumFractionDigits: 1,
    });
  const time = Math.max(0, ms);
  if (time < 1000) return unit(Math.floor(time), "millisecond");
  if (time < 60_000) return unit(Math.floor(time / 100) / 10, "second");
  const seconds = Math.floor(time / 1000);
  const [big, bigName, small, smallName] =
    seconds < 3600
      ? [Math.floor(seconds / 60), "minute", seconds % 60, "second"]
      : [
          Math.floor(seconds / 3600),
          "hour",
          Math.floor(seconds / 60) % 60,
          "minute",
        ];
  const first = unit(big, bigName);
  return small ? `${first} ${unit(small, smallName)}` : first;
}
