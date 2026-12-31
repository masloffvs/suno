import type { Row } from "./rows";

const number = (value: number) => value.toLocaleString("ru-RU");
const percent = (value: number) =>
  value.toLocaleString("ru-RU", { style: "percent", maximumFractionDigits: 1 });

/** Colours come from currentColor, so it fits a card of any tone. */
export function CampaignBreakdown({
  rows,
  total,
  empty,
  all = false,
}: {
  rows: Row[];
  total: number;
  empty: string;
  /** The rows are the whole set, so a share of the total says nothing. */
  all?: boolean;
}) {
  if (!rows.length) return <p className="py-3 text-xs">{empty}</p>;
  const sorted = [...rows].sort((a, b) => b.clicks - a.clicks);
  const sum = rows.reduce((value, row) => value + row.clicks, 0);
  const top = sorted[0].clicks || 1;
  const share = (value: number) => percent(total ? value / total : 0);
  const average = number(Math.round(sum / rows.length));
  const running = rows
    .filter((row) => row.active)
    .reduce((value, row) => value + row.clicks, 0);
  const stats = all
    ? [
        ["Кампаний", number(rows.length)],
        ["С активных", share(running)],
        ["В среднем", average],
      ]
    : [
        ["Клики", number(sum)],
        ["Доля от всех", share(sum)],
        ["В среднем", average],
      ];
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-2 border-y border-current/15 py-3">
        {stats.map(([name, value]) => (
          <div key={name}>
            <dt className="text-[11px] opacity-80">{name}</dt>
            <dd className="mt-0.5 text-base font-medium tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <ol className="space-y-3">
        {sorted.map((row) => (
          <li key={row.id} className="space-y-1.5 text-xs">
            <div className="flex items-baseline gap-2">
              <span className="min-w-0 truncate font-medium">{row.name}</span>
              <span className="shrink-0 opacity-80">{row.goal}</span>
              <span className="ml-auto shrink-0 tabular-nums">
                {number(row.clicks)}
              </span>
            </div>
            <div className="h-[3px] overflow-hidden rounded-full bg-current/15">
              <div
                className="h-full rounded-full bg-current"
                style={{ width: (100 * row.clicks) / top + "%" }}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
