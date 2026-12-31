import { lerp, useTween, type Between } from "./use-tween";

export type SeriesPoint = {
  label: string;
  /** Where the point sits, as a share of the plot width. */
  u: number;
  values: number[];
  /** Its place in the new data; -1 while it is on its way out. */
  index: number;
  /** Its number since the window began to slide; thins the axis labels. */
  seq: number;
};

export type SeriesFrame = {
  points: SeriesPoint[];
  names: string[];
  /** The ends of the value axis. */
  low: number;
  high: number;
  /** The share of the width one point owns. */
  slot: number;
  /** How far the window has slid. */
  offset: number;
};

/** Where point `i` of `count` sits. Also answers for places off the plot. */
export type Place = (i: number, count: number) => number;

/**
 * How many points the window moved: `after[i]` is `before[i + shift]`.
 * `null` when the two have no stretch of labels in common.
 */
export function shiftOf(before: string[], after: string[]) {
  const enough = Math.min(2, before.length, after.length);
  if (!enough) return null;
  const matches = (shift: number) => {
    const first = Math.max(0, -shift);
    const end = Math.min(after.length, before.length - shift);
    if (end - first < enough) return false;
    for (let i = first; i < end; i++)
      if (after[i] !== before[i + shift]) return false;
    return true;
  };
  for (let size = 0; size < Math.max(before.length, after.length); size++) {
    if (matches(size)) return size;
    if (size && matches(-size)) return -size;
  }
  return null;
}

/**
 * Points that stay keep moving from where they are, new ones come in from
 * beyond the edge, dropped ones leave the same way.
 */
export function betweenFrames(place: Place, rise: boolean): Between<SeriesFrame> {
  return (from, to) => {
    const before = from.points.filter((point) => point.index >= 0);
    const count = to.points.length;
    const shift = shiftOf(
      before.map((point) => point.label),
      to.points.map((point) => point.label),
    );
    // A series that was not there before grows from zero.
    const old = (point: SeriesPoint) =>
      to.names.map((name) => point.values[from.names.indexOf(name)] ?? 0);

    const offset = shift === null ? 0 : from.offset + shift;
    const moves = to.points.map((point, i) => {
      const end = { ...point, seq: i + offset };
      const kept = shift === null ? undefined : before[i + shift];
      if (kept) return [{ ...end, u: kept.u, values: old(kept) }, end];
      if (!before.length)
        return [{ ...end, values: end.values.map(() => 0) }, end];
      if (shift === null) {
        // Unrelated data: reshape in place.
        const near = Math.round(
          (i / Math.max(1, count - 1)) * (before.length - 1),
        );
        return [{ ...end, values: old(before[near]) }, end];
      }
      const start = {
        ...end,
        u: place(i + shift, before.length),
        values: rise ? end.values.map(() => 0) : end.values,
      };
      return [start, end];
    });

    if (count && shift !== null)
      before.forEach((point, j) => {
        const i = j - shift;
        if (i >= 0 && i < count) return;
        const start = { ...point, index: -1, values: old(point) };
        moves.push([start, { ...start, u: place(i, count) }]);
      });
    // Anything still leaving from the previous change finishes its way out.
    for (const point of from.points)
      if (point.index < 0 && point.u > 0 && point.u < 1) {
        const start = { ...point, values: old(point) };
        moves.push([start, { ...start, u: point.u < 0.5 ? -0.1 : 1.1 }]);
      }
    moves.sort((a, b) => a[1].u - b[1].u);

    return (t) => ({
      names: to.names,
      low: lerp(from.low, to.low, t),
      high: lerp(from.high, to.high, t),
      slot: lerp(from.slot || to.slot, to.slot, t),
      offset,
      points: moves
        .filter(([, end]) => t < 1 || end.index >= 0)
        .map(([start, end]) => ({
          ...end,
          u: lerp(start.u, end.u, t),
          values: end.values.map((value, s) => lerp(start.values[s], value, t)),
        })),
    });
  };
}

/** Very long series are redrawn at once: tweening them would stutter. */
const LIMIT = 3000;

export function useSeriesTween({
  labels,
  series,
  domain: [low, high],
  place,
  rise = false,
}: {
  labels: string[];
  series: { label: string; values: number[] }[];
  domain: number[];
  place: Place;
  /** New points grow from zero, as columns do. */
  rise?: boolean;
}) {
  const names = series.map((item) => item.label);
  const target: SeriesFrame = {
    names,
    low,
    high,
    slot: 1 / Math.max(1, labels.length),
    offset: 0,
    points: labels.map((label, i) => ({
      label,
      index: i,
      seq: i,
      u: place(i, labels.length),
      values: series.map((item) => item.values[i] ?? NaN),
    })),
  };
  return useTween(
    target,
    JSON.stringify([labels, names, series.map((item) => item.values)]),
    betweenFrames(place, rise),
    labels.length * series.length <= LIMIT,
  );
}
