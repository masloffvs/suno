import { useEffect, useRef, useState } from "react";
import {
  JobRuns,
  SchedulePicker,
  Switch,
  scheduleToCron,
  useLocale,
  type JobRun,
  type Schedule,
} from "../src";

const strings = {
  ru: {
    title: "Обновление витрины orders_daily",
    utc: "Время сервера (UTC)",
    cron: "Как cron",
    noCron: "cron так не умеет",
    runs: "Запуски",
    manual: "вручную",
    planned: "по расписанию",
    rows: "12 480 строк",
    timeout:
      "Code: 159. Превышено время выполнения запроса (300 с)\nwhile executing INSERT INTO orders_daily SELECT …\nПрочитано 48 210 332 строки из таблицы orders.",
    lost: "Соединение с clickhouse-01:9000 разорвано",
  },
  en: {
    title: "Refresh of the orders_daily view",
    utc: "Server time (UTC)",
    cron: "As cron",
    noCron: "cron cannot say this",
    runs: "Runs",
    manual: "manual",
    planned: "scheduled",
    rows: "12,480 rows",
    timeout:
      "Code: 159. Timeout exceeded while running the query (300 s)\nwhile executing INSERT INTO orders_daily SELECT …\nRead 48,210,332 rows from the table orders.",
    lost: "The connection to clickhouse-01:9000 was lost",
  },
};

type Text = (typeof strings)["en"];

type Stored = Omit<JobRun, "error" | "note"> & {
  error?: "timeout" | "lost";
  note: "manual" | "planned" | "rows";
};

const hour = 3_600_000;

/** Invented history. The words are put in when shown, so they follow the language. */
function history(now: number): Stored[] {
  return [
    {
      id: "5",
      status: "success",
      startedAt: now - 2 * hour,
      durationMs: 48_300,
      note: "rows",
    },
    {
      id: "4",
      status: "failed",
      startedAt: now - 26 * hour,
      durationMs: 300_400,
      error: "timeout",
      note: "planned",
    },
    {
      id: "3",
      status: "cancelled",
      startedAt: now - 50 * hour,
      durationMs: 4_200,
      note: "manual",
    },
    {
      id: "2",
      status: "failed",
      startedAt: now - 74 * hour,
      durationMs: 830,
      error: "lost",
      note: "planned",
    },
    {
      id: "1",
      status: "success",
      startedAt: now - 98 * hour,
      durationMs: 3_912_000,
      note: "planned",
    },
  ];
}

const shown = (runs: Stored[], t: Text): JobRun[] =>
  runs.map((run) => ({
    ...run,
    note: t[run.note],
    error: run.error && t[run.error],
  }));

export function ScheduleDemo() {
  const { code } = useLocale();
  const t = code.startsWith("ru") ? strings.ru : strings.en;
  const [schedule, setSchedule] = useState<Schedule>({
    kind: "weekly",
    days: [1, 2, 3, 4, 5],
    time: "06:30",
  });
  const [utc, setUtc] = useState(false);
  const [runs, setRuns] = useState(() => history(Date.now()));
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const started = useRef(0);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const later = (ms: number, work: () => void) =>
    timers.current.add(setTimeout(work, ms));

  /** A pretend run: queued, running for a while, then done. */
  function start() {
    const number = ++started.current;
    const id = "new" + number;
    const change = (patch: Partial<Stored>) =>
      setRuns((list) =>
        list.map((run) => (run.id === id ? { ...run, ...patch } : run)),
      );
    return new Promise<void>((resolve) => {
      later(500, () => {
        setRuns((list) => [
          { id, status: "queued", startedAt: Date.now(), note: "manual" },
          ...list,
        ]);
        resolve();
        later(900, () => {
          const startedAt = Date.now();
          change({ status: "running", startedAt });
          later(4000, () =>
            change({
              status: number % 2 ? "success" : "failed",
              error: number % 2 ? undefined : "lost",
              durationMs: Date.now() - startedAt,
            }),
          );
        });
      });
    });
  }

  return (
    <div className="@container mx-auto w-full max-w-5xl">
      <div className="grid items-start gap-3 @3xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="card-surface min-w-0 space-y-3 bg-panel p-4 text-xs">
          <h2 className="text-sm font-semibold wrap-anywhere">{t.title}</h2>
          <SchedulePicker value={schedule} onChange={setSchedule} utc={utc} />
          <label className="flex items-center justify-between gap-2">
            {t.utc}
            <Switch label={t.utc} checked={utc} onChange={setUtc} />
          </label>
          <p className="flex flex-wrap justify-between gap-2 text-muted">
            {t.cron}
            <code className="font-mono text-ink wrap-anywhere">
              {scheduleToCron(schedule) ?? t.noCron}
            </code>
          </p>
        </div>
        <JobRuns
          label={t.runs}
          runs={shown(runs, t)}
          onRunNow={start}
          onRetry={start}
          utc={utc}
        />
      </div>
    </div>
  );
}
