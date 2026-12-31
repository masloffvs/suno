import { arc, pie } from "d3-shape";
import { useState } from "react";
import { seriesColor } from "./chart";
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

/** Parts of one whole. Past six parts the tail is folded into one. */
export function DonutChart({
  data,
  label,
  caption,
  format,
}: {
  data: DonutSlice[];
  /** Accessible name of the chart. */
  label: string;
  caption?: string;
  format?: (value: number) => string;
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

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <div className="relative size-40 shrink-0">
        <svg
          width={160}
          height={160}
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
        <div className="pointer-events-none absolute inset-0 grid place-content-center px-8 text-center">
          <b className="text-xl leading-tight font-medium">
            {print(active === null ? total : slices[active].value)}
          </b>
          <span className="truncate text-xs text-muted">
            {active === null
              ? (caption ?? system.chart.total)
              : slices[active].label}
          </span>
        </div>
      </div>
      <ul className="min-w-44 flex-1 text-xs">
        {slices.map((slice, i) => (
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
              <span className="w-9 text-right text-muted tabular-nums">
                {number(total ? slice.value / total : 0, { style: "percent" })}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
