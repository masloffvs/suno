import { useState, type KeyboardEvent } from "react";
import { ChartTooltip, TooltipRow, useWidth } from "./chart";
import { useLocale } from "../i18n";

/** `date` is a calendar day as YYYY-MM-DD. */
export type ActivityDay = { date: string; count: number };

const DAY = 86_400_000,
  LEFT = 24,
  TOP = 18,
  GAP = 3;
const LEVELS = [0, 25, 50, 75, 100];
const month = { month: "short", timeZone: "UTC" } as const;
const weekdayName = { weekday: "short", timeZone: "UTC" } as const;
const fullDate = {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
} as const;

const shade = (level: number) =>
  level
    ? `color-mix(in srgb, var(--color-leaf) ${LEVELS[level]}%, var(--color-panel))`
    : "var(--color-paper)";

const key = (time: number) => new Date(time).toISOString().slice(0, 10);

function today() {
  const now = new Date();
  return key(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * A calendar of daily activity: a column per week, Monday on top.
 * Narrow containers drop the oldest weeks instead of shrinking cells.
 */
export function ActivityCalendar({
  data,
  label,
  unit,
  end = today(),
  weeks = 53,
}: {
  data: ActivityDay[];
  /** Accessible name of the calendar. */
  label: string;
  /** What is counted; «actions» by default. */
  unit?: string;
  end?: string;
  weeks?: number;
}) {
  const [ref, width] = useWidth();
  const { system, number, date } = useLocale();
  const text = system.calendar;
  const unitOf = (count: number) => unit ?? text.actions(count);
  const [selected, setSelected] = useState<number | null>(null);
  const counts = new Map<string, number>();
  for (const day of data)
    counts.set(day.date, (counts.get(day.date) ?? 0) + day.count);

  const last = Date.parse(end);
  const weekday = (new Date(last).getUTCDay() + 6) % 7;
  const columns = Math.max(
    1,
    Math.min(weeks, Math.floor((width - LEFT + GAP) / (10 + GAP))),
  );
  const size = Math.max(
    1,
    Math.min(14, Math.floor((width - LEFT + GAP) / columns) - GAP),
  );
  const step = size + GAP;
  const first = last - (weekday + (columns - 1) * 7) * DAY;
  const days = Array.from(
    { length: (columns - 1) * 7 + weekday + 1 },
    (_, i) => {
      const time = first + i * DAY;
      return { time, count: counts.get(key(time)) ?? 0 };
    },
  );
  const peak = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  let best = 0,
    run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  // Label a month at its first week, unless the previous label is too close.
  const months: { column: number; text: string }[] = [];
  for (let column = 0; column < columns; column++) {
    const current = new Date(first + column * 7 * DAY).getUTCMonth();
    const before = new Date(first + (column - 1) * 7 * DAY).getUTCMonth();
    const previous = months.at(-1);
    if (current === before) continue;
    if (previous && column - previous.column < 3) months.pop();
    months.push({
      column,
      text: date(first + column * 7 * DAY, month),
    });
  }

  const active = selected !== null && selected < days.length ? selected : null;
  function onKeyDown(event: KeyboardEvent) {
    const move = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[
      event.key
    ];
    if (event.key === "Escape") setSelected(null);
    if (move === undefined) return;
    event.preventDefault();
    setSelected(
      Math.min(
        days.length - 1,
        Math.max(0, active === null ? days.length - 1 : active + move),
      ),
    );
  }

  return (
    <div>
      <div ref={ref} className="relative">
        <svg
          width="100%"
          height={TOP + 7 * step - GAP + 2}
          role="img"
          aria-label={`${label}: ${number(total)} ${unitOf(total)}, ${text.best} ${number(best)} ${text.days(best)}`}
          tabIndex={0}
          className="block rounded-md"
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
          onPointerLeave={() => setSelected(null)}
        >
          {width > 0 && (
            <>
              {[0, 2, 4].map((day, i) => (
                <text
                  key={day}
                  x={0}
                  y={TOP + i * 2 * step + size / 2}
                  dy="0.32em"
                  className="fill-muted text-[10px] capitalize"
                >
                  {date(first + day * DAY, weekdayName)}
                </text>
              ))}
              {months.map(({ column, text }) => (
                <text
                  key={column}
                  x={LEFT + column * step}
                  y={11}
                  className="fill-muted text-[10px]"
                >
                  {column < columns - 1 && text}
                </text>
              ))}
              {days.map((day, i) => (
                <rect
                  key={day.time}
                  x={LEFT + Math.floor(i / 7) * step}
                  y={TOP + (i % 7) * step}
                  width={size}
                  height={size}
                  rx={3}
                  fill={shade(Math.ceil((day.count / peak) * 4))}
                  strokeWidth={1.5}
                  className={`motion-safe:transition-[fill] motion-safe:duration-500 ${active === i ? "stroke-ink" : ""}`}
                  onPointerEnter={() => setSelected(i)}
                />
              ))}
            </>
          )}
        </svg>
        {active !== null && (
          <ChartTooltip
            x={LEFT + Math.floor(active / 7) * step + size / 2}
            width={width}
          >
            <p className="text-muted">{date(days[active].time, fullDate)}</p>
            <TooltipRow
              value={number(days[active].count)}
              label={unitOf(days[active].count)}
            />
          </ChartTooltip>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          <b className="text-ink">{number(total)}</b> {unitOf(total)} ·{" "}
          {text.best} <b className="text-ink">{number(best)}</b>{" "}
          {text.days(best)} · {text.current}{" "}
          <b className="text-ink">{number(run)}</b> {text.days(run)}
        </span>
        <span aria-hidden="true" className="flex items-center gap-1">
          {text.less}
          {LEVELS.map((_, level) => (
            <span
              key={level}
              className="size-2.5 rounded-[3px]"
              style={{ background: shade(level) }}
            />
          ))}
          {text.more}
        </span>
      </div>
    </div>
  );
}
