import { scaleLinear } from "d3-scale";
import { useMemo } from "react";
import { Panel } from "../src";
import type { Row } from "./rows";

export default function Traffic({ rows }: { rows: Row[] }) {
  const grid = useMemo(() => {
    const bins = Array<number>(168).fill(0);
    // Spread each demo campaign's clicks over a sample week, with an evening peak.
    let seed = 17;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const row of rows)
      for (let i = 0; i < row.clicks; i++) {
        const day = Math.floor(random() * 7);
        const hour = Math.floor(
          random() < 0.5 ? random() * 24 : 12 + random() * 11,
        );
        bins[day * 24 + hour]++;
      }
    return bins;
  }, [rows]);
  const opacity = scaleLinear()
    .domain([0, Math.max(...grid, 1)])
    .range([0.08, 1]);
  return (
    <Panel title="Клики по дням и часам">
      <div className="overflow-auto p-3">
        <div className="min-w-[420px] space-y-1">
          {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((day, d) => (
            <div
              key={day}
              className="grid grid-cols-[28px_repeat(24,1fr)] items-center gap-1 text-xs text-muted"
            >
              {day}
              {grid.slice(d * 24, d * 24 + 24).map((count, h) => (
                <div
                  key={h}
                  title={day + " " + h + ":00 · " + count}
                  className="h-7 rounded-sm bg-leaf"
                  style={{ opacity: opacity(count) }}
                />
              ))}
            </div>
          ))}
          <div className="grid grid-cols-[28px_repeat(8,1fr)] gap-1 text-xs text-muted">
            <span />
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>{i * 3}:00</span>
            ))}
          </div>
        </div>
      </div>
      <p className="px-3 pb-3 text-xs text-muted">
        Пример за неделю. Чем насыщеннее цвет, тем больше кликов.
      </p>
    </Panel>
  );
}
