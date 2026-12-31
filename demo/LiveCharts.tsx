import { useEffect, useState } from "react";
import {
  BarChart,
  Button,
  DonutChart,
  LineChart,
  MiniBars,
  Panel,
  Sparkline,
  Switch,
} from "../src";

const WINDOW = 24;
const START = Date.UTC(2026, 0, 1, 12);
const clock = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

/** An invented minute of traffic; the same minute always reads the same. */
function minute(i: number) {
  const wave = (period: number, shift: number) =>
    Math.sin((i + shift) / period) * 0.5 + Math.sin(i * 2.3 + shift) * 0.2 + 1;
  return {
    label: clock.format(START + i * 60_000),
    reads: Math.round(120 * wave(4, 0)),
    writes: Math.round(70 * wave(3, 5)),
  };
}

/** Charts that receive a new point every couple of seconds. */
export default function LiveCharts() {
  const [count, setCount] = useState(WINDOW);
  const [running, setRunning] = useState(true);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setCount((c) => c + 1), 1800);
    return () => clearInterval(timer);
  }, [running]);

  const shown = Array.from({ length: WINDOW }, (_, i) =>
    minute(count - WINDOW + i),
  );
  const labels = shown.map((m) => m.label);
  const reads = shown.map((m) => m.reads);
  const writes = shown.map((m) => m.writes);
  // Totals since the page opened, so the ring keeps shifting.
  const seen = Array.from({ length: count }, (_, i) => minute(i));

  return (
    <Panel title="Живые данные">
      <div className="space-y-4 px-3 pb-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <Switch label="Поток данных" checked={running} onChange={setRunning} />
          {running ? "Точка каждые пару секунд" : "Поток на паузе"}
          <Button tone="secondary" onClick={() => setCount((c) => c + 1)}>
            Добавить точку
          </Button>
          <Button tone="secondary" onClick={() => setCount((c) => c + 6)}>
            Добавить шесть
          </Button>
          <span className="ml-auto flex items-center gap-3 text-ink">
            <Sparkline values={reads} />
            <MiniBars tone="light" values={reads.slice(-12)} />
          </span>
        </div>
        <LineChart
          area
          label="Запросы по минутам"
          labels={labels}
          series={[
            { label: "Чтение", values: reads },
            { label: "Запись", values: writes },
          ]}
        />
        <div className="grid gap-4 @3xl:grid-cols-2">
          <BarChart
            stacked
            height={188}
            label="Последние запросы по минутам"
            labels={labels.slice(-10)}
            series={[
              { label: "Чтение", values: reads.slice(-10) },
              { label: "Запись", values: writes.slice(-10) },
            ]}
          />
          <DonutChart
            label="Доли запросов"
            caption="запросов"
            data={[
              {
                label: "Чтение",
                value: seen.reduce((sum, m) => sum + m.reads, 0),
              },
              {
                label: "Запись",
                value: seen.reduce((sum, m) => sum + m.writes, 0),
              },
            ]}
          />
        </div>
      </div>
    </Panel>
  );
}
