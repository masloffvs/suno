import { scaleLinear } from "d3-scale";
import { useMemo } from "react";
import { Panel } from "../src";
import type { Row } from "./rows";

export default function Ranking({ rows }: { rows: Row[] }) {
  const sorted = useMemo(
    () => [...rows].sort((a, b) => b.clicks - a.clicks),
    [rows],
  );
  const width = scaleLinear()
    .domain([0, sorted[0]?.clicks || 1])
    .range([0, 100]);
  return (
    <Panel title="Кампании по числу кликов">
      <ol className="space-y-3 p-4">
        {sorted.map((row) => (
          <li key={row.id} className="space-y-1">
            <div className="flex justify-between gap-2 text-xs">
              <span className="truncate">{row.name}</span>
              <b className="tabular-nums">
                {row.clicks.toLocaleString("ru-RU")}
              </b>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-paper">
              <div
                className="h-full rounded-full bg-leaf"
                style={{ width: width(row.clicks) + "%" }}
              />
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
