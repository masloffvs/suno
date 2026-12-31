import { useMemo, useState } from "react";
import {
  ActivityCalendar,
  BarChart,
  DonutChart,
  LineChart,
  MetricCard,
  Panel,
  Segments,
  Sparkline,
} from "../src";
import LiveCharts from "./LiveCharts";
import type { Row } from "./rows";

const DAY = 86_400_000;
const ranges = ["7 дней", "30 дней", "90 дней"] as const;
const modes = ["Рядом", "Стопкой"] as const;
const short = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** A repeatable sample year ending today: weekends are quieter, traffic grows. */
function sample() {
  let seed = 17;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const now = new Date();
  const end = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({ length: 371 }, (_, i) => {
    const time = end - (370 - i) * DAY;
    const weekend = [0, 6].includes(new Date(time).getUTCDay());
    const level = (0.6 + i / 600) * (weekend ? 0.55 : 1);
    return {
      time,
      search: Math.round((120 + random() * 90) * level),
      social: Math.round((70 + random() * 110) * level),
      mail: Math.round((30 + random() * 60) * level),
      actions:
        random() < (weekend ? 0.55 : 0.12)
          ? 0
          : Math.ceil(random() * 14 * level),
    };
  });
}

export default function Charts({ rows }: { rows: Row[] }) {
  const days = useMemo(sample, []);
  const [range, setRange] = useState<string>(ranges[1]);
  const [mode, setMode] = useState<string>(modes[1]);
  const shown = days.slice(-parseInt(range));
  const labels = shown.map((d) => short.format(d.time));
  const series = [
    { label: "Поиск", values: shown.map((d) => d.search) },
    { label: "Соцсети", values: shown.map((d) => d.social) },
    { label: "Рассылка", values: shown.map((d) => d.mail) },
  ];
  // Eight full weeks, so every column compares the same number of days.
  const weeks = Array.from({ length: 8 }, (_, i) =>
    days.slice(days.length - (8 - i) * 7, days.length - (7 - i) * 7),
  );
  const weekly = (pick: "search" | "social" | "mail") =>
    weeks.map((week) => week.reduce((sum, d) => sum + d[pick], 0));

  return (
    <div className="space-y-3">
      <LiveCharts />
      <div className="max-w-72">
        <Segments
          label="Период"
          values={ranges}
          value={range}
          onChange={setRange}
        />
      </div>
      <div className="grid gap-3 @xl:grid-cols-3">
        {series.map((item, i) => (
          <MetricCard
            key={item.label}
            label={item.label}
            tone={(["dark", "bright", "plain"] as const)[i]}
            value={item.values
              .reduce((sum, v) => sum + v, 0)
              .toLocaleString("ru-RU")}
          >
            <Sparkline values={item.values} />
          </MetricCard>
        ))}
      </div>
      <Panel title="Переходы по каналам">
        <div className="px-3 pb-2">
          <LineChart
            label="Переходы по каналам по дням"
            labels={labels}
            series={series}
          />
        </div>
      </Panel>
      <div className="grid gap-3 @3xl:grid-cols-2">
        <Panel title="Всего переходов">
          <div className="px-3 pb-2">
            <LineChart
              area
              label="Все переходы по дням"
              labels={labels}
              series={[
                {
                  label: "переходов",
                  values: shown.map((d) => d.search + d.social + d.mail),
                },
              ]}
            />
          </div>
        </Panel>
        <Panel title="По неделям">
          <div className="space-y-2 px-3 pb-2">
            <div className="max-w-48">
              <Segments
                label="Вид столбцов"
                values={modes}
                value={mode}
                onChange={setMode}
              />
            </div>
            <BarChart
              label="Переходы по неделям"
              stacked={mode === modes[1]}
              height={188}
              labels={weeks.map((week) => short.format(week[0].time))}
              series={[
                { label: "Поиск", values: weekly("search") },
                { label: "Соцсети", values: weekly("social") },
                { label: "Рассылка", values: weekly("mail") },
              ]}
            />
          </div>
        </Panel>
      </div>
      <Panel title="Клики по целям">
        <div className="px-3 py-2">
          <DonutChart
            label="Доли целей по кликам"
            caption="кликов"
            data={["Трафик", "Продажи", "Охват"].map((goal) => ({
              label: goal,
              value: rows
                .filter((row) => row.goal === goal)
                .reduce((sum, row) => sum + row.clicks, 0),
            }))}
          />
        </div>
      </Panel>
      <Panel title="Активность по дням">
        <div className="px-4 pb-3">
          <ActivityCalendar
            label="Активность по дням"
            data={days.map((d) => ({
              date: new Date(d.time).toISOString().slice(0, 10),
              count: d.actions,
            }))}
          />
        </div>
      </Panel>
    </div>
  );
}
