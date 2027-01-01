/**
 * The room a block has, in pixels. Blocks given one show what fits in it
 * instead of scrolling. The box of a widget of WidgetLayout is one.
 */
export type Fit = { width: number; height: number };

/**
 * How many rows of a list fit into `height`. When not all do, a line of
 * `more` pixels is left for saying how many are missing.
 */
export function fitRows(total: number, height: number, row: number, more = 20) {
  if (total * row <= height) return total;
  return Math.max(0, Math.floor((height - more) / row));
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
