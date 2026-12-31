/** «The last 15 minutes»: it moves with time, so it is stored as it is. */
export type RelativeRange = { last: number; unit: "minute" | "hour" | "day" };

/** Two fixed moments, in milliseconds since 1970, so that it survives JSON. */
export type AbsoluteRange = { from: number; to: number };

export type DateRange = RelativeRange | AbsoluteRange;

export const datePresets: readonly RelativeRange[] = [
  { last: 15, unit: "minute" },
  { last: 1, unit: "hour" },
  { last: 24, unit: "hour" },
  { last: 7, unit: "day" },
  { last: 30, unit: "day" },
];

const length = { minute: 60_000, hour: 3_600_000, day: 86_400_000 };

/**
 * The two dates a range stands for. A relative one is counted back from `now`,
 * so call it again for fresh data. A day here is 24 hours.
 */
export function resolveDateRange(
  range: DateRange,
  now: Date | number = Date.now(),
): { from: Date; to: Date } {
  if ("from" in range)
    return { from: new Date(range.from), to: new Date(range.to) };
  const to = new Date(now);
  return {
    from: new Date(to.getTime() - range.last * length[range.unit]),
    to,
  };
}
