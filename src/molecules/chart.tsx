import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import type { Locale } from "../i18n";

export type ChartSeries = {
  label: string;
  values: number[];
  /** Its own color, for things the app colors itself; by default a slot of the palette. */
  color?: string;
};

/** A lone series follows the accent; several take fixed, colour-blind-safe slots. */
export function seriesColor(index: number, count: number) {
  if (count < 2) return "var(--color-leaf)";
  return index < 6 ? `var(--chart-${index + 1})` : "var(--color-muted)";
}

/** The color of one series of a chart: its own, or the slot it stands in. */
export const colorAt = (series: readonly ChartSeries[], index: number) =>
  series[index]?.color ?? seriesColor(index, series.length);

export function formatTick(value: number, max: number, { number }: Locale) {
  return number(value, max >= 10000 ? { notation: "compact" } : undefined);
}

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** The hovered or keyboard-selected column, shared by line and bar charts. */
export function useActiveIndex(count: number) {
  const [index, setIndex] = useState<number | null>(null);
  const active = index !== null && index < count ? index : null;
  function onKeyDown(event: KeyboardEvent) {
    const next = {
      ArrowLeft: (active ?? count) - 1,
      ArrowRight: (active ?? -1) + 1,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (event.key === "Escape") setIndex(null);
    if (next === undefined) return;
    event.preventDefault();
    setIndex(Math.min(count - 1, Math.max(0, next)));
  }
  return { active, setIndex, onKeyDown };
}

export function ChartTooltip({
  x,
  width,
  children,
}: {
  x: number;
  width: number;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 min-w-28 rounded-xl border border-line bg-panel px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg"
      style={x > width / 2 ? { right: width - x + 10 } : { left: x + 10 }}
    >
      {children}
    </div>
  );
}

export function TooltipRow({
  color,
  label,
  value,
}: {
  color?: string;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {color && (
        <span
          className="h-0.5 w-2.5 rounded-full"
          style={{ background: color }}
        />
      )}
      <b className="tabular-nums">{value}</b>
      <span className="text-muted">{label}</span>
    </div>
  );
}

export function ChartLegend({
  series,
  line,
}: {
  series: ChartSeries[];
  line?: boolean;
}) {
  if (series.length < 2) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
      {series.map((item, i) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className={line ? "h-0.5 w-3 rounded-full" : "size-2 rounded-sm"}
            style={{ background: colorAt(series, i) }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** The same numbers for screen readers, so nothing is hidden behind hover. */
export function ChartTable({
  caption,
  labels,
  series,
  format,
}: {
  caption: string;
  labels: string[];
  series: ChartSeries[];
  format: (value: number) => string;
}) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <td />
            {series.map((item) => (
              <th key={item.label} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={i}>
              <th scope="row">{label}</th>
              {series.map((item) => (
                <td key={item.label}>
                  {Number.isFinite(item.values[i])
                    ? format(item.values[i])
                    : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
