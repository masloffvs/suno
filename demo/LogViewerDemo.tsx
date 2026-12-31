import { useEffect, useState } from "react";
import {
  Button,
  LogViewer,
  useLocale,
  useLogFilter,
  type LogEntry,
  type LogLevel,
} from "../src";

/** As many as the demo keeps: the oldest leave when new ones come. */
const KEPT = 10_000;

// Services write their logs in English, so the invented ones do too.
const events: [LogLevel, number, string, (n: number) => string][] = [
  ["info", 30, "api", (n) => `GET /v1/orders 200 in ${(n % 180) + 4} ms`],
  ["info", 14, "api", (n) => `POST /v1/orders 201 order=${n % 90000}`],
  ["debug", 20, "cache", (n) => `cache hit for product:${n % 5000}`],
  ["trace", 10, "db", (n) => `pool: connection ${n % 24} returned`],
  ["info", 10, "worker", (n) => `job send-receipt:${n % 9000} finished`],
  ["warn", 8, "db", (n) => `slow query on orders took ${900 + (n % 2100)} ms`],
  ["warn", 3, "worker", (n) => `retrying webhook, attempt ${(n % 4) + 2} of 5`],
  ["error", 4, "payments", (n) => `provider timeout for payment ${n % 70000}`],
  ["error", 1, "api", (n) => `unhandled error: cannot read order ${n % 90000}`],
  ["fatal", 0.2, "db", () => "lost connection to the primary database"],
];
const total = events.reduce((sum, event) => sum + event[1], 0);

/** The same record for the same number: nothing changes between renders. */
function entry(id: number, time: number): LogEntry {
  const n = Math.imul(id + 7, 2654435761) >>> 0;
  let pick = (n / 2 ** 32) * total;
  const [level, , service, text] =
    events.find((event) => (pick -= event[1]) < 0) ?? events[0];
  const message = text(n >>> 3);
  return {
    id,
    time,
    level,
    message,
    record: {
      _time: new Date(time).toISOString(),
      _msg: message,
      _stream: `{service="${service}",env="demo"}`,
      level,
      service,
      host: `node-${(n % 3) + 1}`,
      trace_id: n.toString(16).padStart(8, "0"),
      ...(level === "error" || level === "fatal"
        ? { error: { code: "ETIMEDOUT", retry: n % 2 === 0 } }
        : {}),
    },
  };
}

function history() {
  const now = Date.now();
  return Array.from({ length: KEPT }, (_, i) =>
    entry(i, now - (KEPT - i) * 420),
  );
}

export function LogViewerDemo() {
  const { code } = useLocale();
  const ru = code === "ru";
  const [entries, setEntries] = useState(history);
  const [live, setLive] = useState(true);
  const filter = useLogFilter(entries);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      const count = 1 + Math.floor(Math.random() * 3);
      const now = Date.now();
      setEntries((old) => {
        const next = (old.at(-1)!.id as number) + 1;
        const added = Array.from({ length: count }, (_, i) =>
          entry(next + i, now + i),
        );
        return [...old.slice(added.length), ...added];
      });
    }, 900);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <LogViewer
      label={ru ? "Логи сервисов" : "Service logs"}
      entries={filter.results}
      query={filter.query}
      onQueryChange={filter.setQuery}
      levels={filter.levels}
      onLevelsChange={filter.setLevels}
      counts={filter.counts}
      height="max(320px, calc(100dvh - 240px))"
      toolbar={
        <Button tone="secondary" onClick={() => setLive(!live)}>
          {live
            ? ru
              ? "Остановить поток"
              : "Stop the stream"
            : ru
              ? "Пустить поток"
              : "Start the stream"}
        </Button>
      }
    />
  );
}
