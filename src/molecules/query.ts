export type QueryResult = {
  /** Headings, in order. Empty for a statement that returns no table. */
  columns: readonly string[];
  /** One array per row, a value per column. */
  rows: readonly (readonly unknown[])[];
  /** As measured by the server. Without it the time of `onRun` is shown. */
  durationMs?: number;
};

/** A query that was run: plain data to keep in state and store. */
export type QueryHistoryEntry = {
  query: string;
  /** When it was started, as `Date.now()`. */
  at: number;
  durationMs: number;
  /** Absent when it failed. */
  rows?: number;
  failed?: boolean;
};

export function formatDuration(
  ms: number,
  number: (value: number, options?: Intl.NumberFormatOptions) => string,
) {
  const seconds = ms >= 1000;
  return number(seconds ? ms / 1000 : ms, {
    style: "unit",
    unit: seconds ? "second" : "millisecond",
    maximumFractionDigits: seconds ? 2 : 0,
  });
}
