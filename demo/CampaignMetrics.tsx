import { useMemo } from "react";
import { ExpandableCard, MiniBars, ProgressRing } from "../src";
import { CampaignBreakdown } from "./CampaignBreakdown";
import type { Row } from "./rows";

export function CampaignMetrics({ rows }: { rows: Row[] }) {
  const { total, active } = useMemo(
    () => ({
      total: rows.reduce((sum, r) => sum + r.clicks, 0),
      active: rows.filter((r) => r.active).length,
    }),
    [rows],
  );
  // The sparklines have room for a handful of bars.
  const recent = rows.slice(-8);
  const breakdown = (part: Row[], empty: string) => (
    <CampaignBreakdown rows={part} total={total} empty={empty} />
  );
  return (
    <div className="grid gap-3 @xl:grid-cols-3">
      <ExpandableCard
        label="Всего кликов"
        value={total.toLocaleString("ru-RU")}
        tone="dark"
        details={
          <CampaignBreakdown
            all
            rows={rows}
            total={total}
            empty="Кампаний пока нет."
          />
        }
      >
        <MiniBars values={recent.map((r) => r.clicks)} />
      </ExpandableCard>
      <ExpandableCard
        label="Активные кампании"
        value={active + " / " + rows.length}
        tone="bright"
        details={breakdown(
          rows.filter((r) => r.active),
          "Все кампании на паузе.",
        )}
      >
        <ProgressRing fraction={active / Math.max(1, rows.length)} />
      </ExpandableCard>
      <ExpandableCard
        label="На паузе"
        value={rows.length - active}
        details={breakdown(
          rows.filter((r) => !r.active),
          "Все кампании активны.",
        )}
      >
        <MiniBars
          values={recent.map((r) => r.clicks)}
          highlighted={recent.map((r) => !r.active)}
          tone="light"
        />
      </ExpandableCard>
    </div>
  );
}
