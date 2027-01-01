import { arc, pie } from "d3-shape";
import { useState } from "react";
import { seriesColor } from "./chart";
import { fitRows, type Fit } from "./fit";
import { lerp, useTween, type Between } from "../hooks/use-tween";
import { useLocale } from "../i18n";

export type DonutSlice = { label: string; value: number };

const SLOTS = 6;

type Part = DonutSlice & { color: string; leaving?: boolean };

/** New slices open up from nothing, removed ones close. */
const betweenParts: Between<Part[]> = (from, to) => {
  const stay = new Set(to.map((part) => part.label));
  const old = new Map(from.map((part) => [part.label, part.value]));
  const moves = [
    ...to,
    ...from
      .filter((part) => !stay.has(part.label))
      .map((part) => ({ ...part, value: 0, leaving: true })),
  ];
  return (t) =>
    moves
      .filter((part) => t < 1 || !part.leaving)
      .map((part) => ({
        ...part,
        value: lerp(old.get(part.label) ?? 0, part.value, t),
      }));
};

const ROW = 24;

/** The size of the ring, and where the legend goes and how long it may be. */
function place(fit: Fit | undefined, count: number) {
  if (!fit) return { size: 160, side: false, rows: count };
  const { width, height } = fit;
  // Below the ring while all of the legend fits there.
  const under = Math.min(160, width, height - count * ROW - 12);
  if (width < 360 && under >= 110)
    return { size: under, side: false, rows: count };
  const beside = Math.min(160, height, Math.floor(width * 0.45));
  if (width >= 220 && beside >= 64)
    return { size: beside, side: true, rows: Math.floor(height / ROW) };
  return {
    size: Math.max(48, Math.min(160, width, height)),
    side: false,
    rows: 0,
  };
}

/** Parts of one whole. Past six parts the tail is folded into one. */
export function DonutChart({
  data,
  label,
  caption,
  format,
  fit,
}: {
  data: DonutSlice[];
  /** Accessible name of the chart. */
  label: string;
  caption?: string;
  format?: (value: number) => string;
  /**
   * The room there is: the ring shrinks to it and the legend stands beside,
   * below or not at all.
   */
  fit?: Fit;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const { system, number } = useLocale();
  const print = format ?? number;
  const folded = data.length > SLOTS;
  const slices = folded
    ? [
        ...data.slice(0, SLOTS - 1),
        {
          label: system.chart.other,
          value: data.slice(SLOTS - 1).reduce((sum, d) => sum + d.value, 0),
        },
      ]
    : data;
  const total = slices.reduce((sum, d) => sum + Math.max(0, d.value), 0);
  const active = hovered !== null && hovered < slices.length ? hovered : null;
  const color = (i: number) =>
    folded && i === SLOTS - 1
      ? "var(--color-muted)"
      : seriesColor(i, slices.length);
  const target = slices.map((slice, i) => ({
    label: slice.label,
    value: Math.max(0, slice.value),
    color: color(i),
  }));
  const shown = useTween(target, JSON.stringify(target), betweenParts);
  const parts = pie<Part>()
    .value((d) => d.value)
    .sort(null)
    .padAngle(shown.filter((d) => d.value > 0).length > 1 ? 0.03 : 0)(shown);
  const ring = arc().innerRadius(56).cornerRadius(3);
  const { size, side, rows } = place(fit, slices.length);
  const listed = slices.slice(0, fitRows(slices.length, rows * ROW, ROW, ROW));

  return (
    <div
      className={
        !fit
          ? "flex flex-wrap items-center justify-center gap-4"
          : `flex h-full items-center justify-center overflow-hidden ${side ? "gap-4" : "flex-col gap-3"}`
      }
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox="-80 -80 160 160"
          role="img"
          aria-label={label}
        >
          {shown.every((part) => part.value === 0) && (
            <circle
              r={65}
              fill="none"
              strokeWidth={18}
              className="stroke-line"
            />
          )}
          {parts.map((part, i) => (
            <path
              key={shown[i].label}
              d={
                ring({
                  innerRadius: 56,
                  outerRadius: active === i ? 79 : 74,
                  startAngle: part.startAngle,
                  endAngle: part.endAngle,
                  padAngle: part.padAngle,
                }) ?? ""
              }
              fill={shown[i].color}
              opacity={active === null || active === i ? 1 : 0.35}
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div
          className={`pointer-events-none absolute inset-0 grid place-content-center text-center ${size < 130 ? "px-4" : "px-8"}`}
        >
          <b
            className={`leading-tight font-medium ${size < 110 ? "text-sm" : "text-xl"}`}
          >
            {print(active === null ? total : slices[active].value)}
          </b>
          {size >= 90 && (
            <span className="truncate text-xs text-muted">
              {active === null
                ? (caption ?? system.chart.total)
                : slices[active].label}
            </span>
          )}
        </div>
      </div>
      {rows > 0 && (
      <ul
        className={`text-xs ${!fit ? "min-w-44 flex-1" : side ? "min-w-0 flex-1" : "w-full"}`}
      >
        {listed.map((slice, i) => (
          <li key={slice.label}>
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-paper"
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
            >
              <span
                className="size-2 shrink-0 rounded-sm"
                style={{ background: color(i) }}
              />
              <span className="mr-auto truncate">{slice.label}</span>
              <b className="tabular-nums">{print(slice.value)}</b>
              {/* In a narrow legend the ring itself says the share. */}
              {(!fit || fit.width - (side ? size + 16 : 0) >= 180) && (
                <span className="w-9 text-right text-muted tabular-nums">
                  {number(total ? slice.value / total : 0, {
                    style: "percent",
                  })}
                </span>
              )}
            </button>
          </li>
        ))}
        {listed.length < slices.length && (
          <li className="px-2 py-1 text-muted">
            {system.widgets.more(number(slices.length - listed.length))}
          </li>
        )}
      </ul>
      )}
    </div>
  );
}
