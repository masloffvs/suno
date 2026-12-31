import { area, curveMonotoneX, line } from "d3-shape";
import { useId } from "react";

/** Averages a long series into a few points: a card has room for the trend only. */
function condense(values: number[], size: number) {
  if (values.length <= size) return values;
  return Array.from({ length: size }, (_, i) => {
    const part = values.slice(
      Math.floor((i * values.length) / size),
      Math.floor(((i + 1) * values.length) / size),
    );
    return part.reduce((sum, v) => sum + v, 0) / part.length;
  });
}

/** A trend without axes, for cards and table rows. Takes the text colour. */
export function Sparkline({
  values,
  width = 80,
  height = 36,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  const fade = useId();
  const points = condense(values, 7);
  const min = Math.min(...points),
    max = Math.max(...points);
  // A floor for the range keeps a 2% wobble from looking like a cliff.
  const span = Math.max(max - min, Math.abs(max) * 0.35);
  const middle = (min + max) / 2;
  const x = (i: number) =>
    4 + (i / Math.max(1, points.length - 1)) * (width - 8);
  const y = (v: number) =>
    height / 2 - (span ? ((v - middle) / span) * (height - 10) : 0);
  const last = points.length - 1;
  return (
    <svg width={width} height={height} aria-hidden="true">
      <linearGradient id={fade} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity={0.22} />
        <stop offset="1" stopColor="currentColor" stopOpacity={0} />
      </linearGradient>
      <path
        d={
          area<number>()
            .x((_, i) => x(i))
            .y0(height)
            .y1(y)
            .curve(curveMonotoneX)(points) ?? ""
        }
        fill={`url(#${fade})`}
      />
      <path
        d={
          line<number>()
            .x((_, i) => x(i))
            .y(y)
            .curve(curveMonotoneX)(points) ?? ""
        }
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        className="stroke-current"
      />
      {last >= 0 && (
        <circle
          cx={x(last)}
          cy={y(points[last])}
          r={3}
          className="fill-current"
        />
      )}
    </svg>
  );
}
