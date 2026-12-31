/** Geometry of WidgetLayout, in grid cells. No React here. */

export type WidgetPosition = {
  id: string;
  /** Column of the left edge, from 0. */
  x: number;
  /** Row of the top edge, from 0. */
  y: number;
  /** Width in columns. */
  w: number;
  /** Height in rows. */
  h: number;
};

export type WidgetSpan = { w: number; h: number };
export type WidgetLimits = {
  id: string;
  size?: Partial<WidgetSpan>;
  minSize?: Partial<WidgetSpan>;
  maxSize?: Partial<WidgetSpan>;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const sameColumns = (a: WidgetPosition, b: WidgetPosition) =>
  a.x < b.x + b.w && b.x < a.x + a.w;

const overlaps = (a: WidgetPosition, b: WidgetPosition) =>
  sameColumns(a, b) && a.y < b.y + b.h && b.y < a.y + a.h;

const byPlace = (a: WidgetPosition, b: WidgetPosition) =>
  a.y - b.y || a.x - b.x;

/** The first row below everything that shares a column with `item`. */
const floor = (item: WidgetPosition, above: readonly WidgetPosition[]) =>
  above.reduce(
    (row, other) =>
      sameColumns(item, other) ? Math.max(row, other.y + other.h) : row,
    0,
  );

export const rowCount = (layout: readonly WidgetPosition[]) =>
  layout.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);

/** Lifts every widget as high as it goes, keeping the order from top down. */
function compact(layout: readonly WidgetPosition[]) {
  const placed: WidgetPosition[] = [];
  for (const item of [...layout].sort(byPlace))
    placed.push({ ...item, y: floor(item, placed) });
  return placed;
}

export function clampSpan(
  span: WidgetSpan,
  limits: WidgetLimits,
  columns: number,
): WidgetSpan {
  const minW = Math.min(columns, limits.minSize?.w ?? 1);
  const minH = limits.minSize?.h ?? 1;
  const maxW = Math.min(columns, limits.maxSize?.w ?? columns);
  const maxH = limits.maxSize?.h ?? Infinity;
  return {
    w: clamp(Math.round(span.w), minW, Math.max(minW, maxW)),
    h: clamp(Math.round(span.h), minH, Math.max(minH, maxH)),
  };
}

/**
 * Makes a stored layout fit the widgets there are now: sizes within limits,
 * no overlaps, and a free place for widgets the layout does not mention.
 */
export function fitLayout(
  layout: readonly WidgetPosition[],
  widgets: readonly WidgetLimits[],
  columns: number,
) {
  const stored = new Map(layout.map((item) => [item.id, item]));
  const known: WidgetPosition[] = [];
  const added: { id: string; span: WidgetSpan }[] = [];
  for (const widget of widgets) {
    const item = stored.get(widget.id);
    const span = clampSpan(
      {
        w: item?.w ?? widget.size?.w ?? 4,
        h: item?.h ?? widget.size?.h ?? 3,
      },
      widget,
      columns,
    );
    if (!item) added.push({ id: widget.id, span });
    else
      known.push({
        id: widget.id,
        x: clamp(Math.round(item.x), 0, columns - span.w),
        y: Math.max(0, Math.round(item.y)),
        ...span,
      });
  }
  const placed = compact(known);
  for (const { id, span } of added) {
    let free: WidgetPosition | undefined;
    for (let y = 0; !free; y++)
      for (let x = 0; x <= columns - span.w && !free; x++) {
        const spot = { id, x, y, ...span };
        if (!placed.some((other) => overlaps(spot, other))) free = spot;
      }
    placed.push(free);
  }
  return placed;
}

/**
 * The layout after one widget was put somewhere else or resized. It stays
 * where it was put and the others make room, then everything is lifted.
 */
export function settleLayout(
  layout: readonly WidgetPosition[],
  moved: WidgetPosition,
) {
  const others: WidgetPosition[] = [];
  for (const item of layout.filter((i) => i.id !== moved.id).sort(byPlace)) {
    const next = { ...item, y: floor(item, others) };
    if (overlaps(next, moved))
      next.y = Math.max(moved.y + moved.h, floor(item, others));
    others.push(next);
  }
  return compact([moved, ...others]);
}

/** One column in reading order, for narrow containers. */
export function stackLayout(layout: readonly WidgetPosition[]) {
  let y = 0;
  return [...layout].sort(byPlace).map((item) => {
    const next = { ...item, x: 0, y, w: 1 };
    y += item.h;
    return next;
  });
}

/**
 * Where one step of an arrow key puts a widget. Up and down jump over the
 * neighbour: a step of one row would be undone by the lifting.
 */
export function nudge(
  layout: readonly WidgetPosition[],
  item: WidgetPosition,
  dx: number,
  dy: number,
  columns: number,
): WidgetPosition {
  const beside = layout.filter(
    (other) => other.id !== item.id && sameColumns(item, other),
  );
  let y = item.y;
  if (dy < 0) {
    const above = beside.filter((other) => other.y < item.y);
    if (above.length) y = Math.max(...above.map((other) => other.y));
  }
  if (dy > 0) {
    const below = beside.filter((other) => other.y > item.y);
    if (below.length) y = Math.min(...below.map((other) => other.y + other.h));
  }
  return { ...item, x: clamp(item.x + dx, 0, columns - item.w), y };
}

export const sameLayout = (
  a: readonly WidgetPosition[],
  b: readonly WidgetPosition[],
) => {
  const before = new Map(a.map((item) => [item.id, item]));
  return (
    a.length === b.length &&
    b.every((item) => {
      const old = before.get(item.id);
      return (
        old &&
        old.x === item.x &&
        old.y === item.y &&
        old.w === item.w &&
        old.h === item.h
      );
    })
  );
};
