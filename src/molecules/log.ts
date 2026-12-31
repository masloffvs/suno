/** From the least to the most severe. */
export const logLevels = [
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
] as const;

export type LogLevel = (typeof logLevels)[number];

export type LogEntry = {
  /** Stays with the entry: opened rows and the reader's place are kept by it. */
  id: string | number;
  /** Milliseconds, or a date the browser can parse, such as `_time`. */
  time: number | string;
  level: LogLevel;
  message: string;
  /** The whole record as stored, shown when the row is opened. */
  record?: Record<string, unknown>;
};

export const logRecord = (entry: LogEntry): Record<string, unknown> =>
  entry.record ?? {
    time: entry.time,
    level: entry.level,
    message: entry.message,
  };
