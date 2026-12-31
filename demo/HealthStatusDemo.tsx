import { useEffect, useRef, useState } from "react";
import {
  DriverLogo,
  HealthCard,
  HealthList,
  HealthStatus,
  Panel,
  useLocale,
  type HealthState,
  type ServiceHealth,
  type UptimePoint,
} from "../src";

const texts = {
  ru: {
    marks: "Значок: в шапке и в строке",
    orders: "База заказов",
    ordersAbout: "PostgreSQL · основной сервер",
    reports: "Отчёты",
    reportsAbout: "ClickHouse · три узла",
    cache: "Кэш сессий",
    cacheAbout: "Redis · один узел",
    files: "Файлы клиентов",
    filesAbout: "S3 · ещё не проверялось",
    services: "Сервисы проекта",
    slow: "Один узел из трёх отвечает с задержкой",
    refused: "connection refused: порт 6379 не отвечает",
    slowNote: "медленные ответы",
    downNote: "нет соединения",
  },
  en: {
    marks: "The mark: in a header and in a row",
    orders: "Orders database",
    ordersAbout: "PostgreSQL · primary server",
    reports: "Reports",
    reportsAbout: "ClickHouse · three nodes",
    cache: "Session cache",
    cacheAbout: "Redis · a single node",
    files: "Customer files",
    filesAbout: "S3 · never checked",
    services: "Project services",
    slow: "One node of three answers late",
    refused: "connection refused: port 6379 does not answer",
    slowNote: "slow answers",
    downNote: "no connection",
  },
};

type Text = (typeof texts)["en"];
type Id = "orders" | "reports" | "cache" | "files";
const ids: Id[] = ["orders", "reports", "cache", "files"];
const states: HealthState[] = ["up", "degraded", "down", "unknown"];
const HOUR = 3_600_000;

/** What is kept of a service; its words are added in the language shown. */
type Kept = {
  state: HealthState;
  latencyMs?: number;
  checkedAt?: number;
  history: Point[];
};
type Point = Omit<UptimePoint, "note">;

/** Invented, but the same on every load: troubles sit at fixed places. */
function made(
  count: number,
  step: number,
  latency: number,
  troubles: Record<number, HealthState>,
): Point[] {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => {
    const state = troubles[count - 1 - i] ?? "up";
    const wave = 1 + 0.18 * Math.sin(i * 1.7) + 0.1 * Math.sin(i * 0.61);
    const days = step >= 24 * HOUR;
    return {
      time: now - (count - 1 - i) * step,
      state,
      uptime: days
        ? { up: 1, degraded: 0.9862, down: 0.8125, unknown: undefined }[state]
        : undefined,
      latencyMs:
        state === "down" || state === "unknown"
          ? undefined
          : latency * wave * (state === "degraded" ? 6 : 1),
    };
  });
}

function start(): Record<Id, Kept> {
  const day = 24 * HOUR,
    half = HOUR / 2,
    now = Date.now();
  return {
    orders: {
      state: "up",
      latencyMs: 4.2,
      checkedAt: now - 40_000,
      history: made(90, day, 4, { 61: "degraded", 23: "down", 22: "degraded" }),
    },
    reports: {
      state: "degraded",
      latencyMs: 1240,
      checkedAt: now - 65_000,
      history: made(90, day, 180, {
        0: "degraded",
        1: "degraded",
        34: "down",
        70: "unknown",
        71: "unknown",
      }),
    },
    cache: {
      state: "down",
      checkedAt: now - 20_000,
      history: made(48, half, 1.3, {
        0: "down",
        1: "down",
        2: "degraded",
        19: "down",
      }),
    },
    files: { state: "unknown", history: [] },
  };
}

export function HealthStatusDemo() {
  const code = useLocale().code === "ru" ? "ru" : "en";
  const t: Text = texts[code];
  const [kept, setKept] = useState(start);
  const [checking, setChecking] = useState<Id[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const set = timers.current;
    return () => set.forEach(clearTimeout);
  }, []);

  // Stands in for the backend: what was broken has recovered.
  function check(id: Id) {
    setChecking((list) => [...list, id]);
    timers.current.add(
      setTimeout(
        () => {
          const now = Date.now();
          const latencyMs = { orders: 4, reports: 210, cache: 1.4, files: 38 }[
            id
          ];
          setChecking((list) => list.filter((item) => item !== id));
          setKept((all) => ({
            ...all,
            [id]: {
              state: "up",
              latencyMs,
              checkedAt: now,
              // The two databases are kept by days: a check adds no bar there.
              history:
                id === "orders" || id === "reports"
                  ? all[id].history
                  : [
                      ...all[id].history.slice(-89),
                      { time: now, state: "up", latencyMs },
                    ],
            },
          }));
        },
        900 + ids.indexOf(id) * 400,
      ),
    );
  }

  const words = {
    orders: [t.orders, t.ordersAbout, "postgres"],
    reports: [t.reports, t.reportsAbout, "clickhouse"],
    cache: [t.cache, t.cacheAbout, "redis"],
    files: [t.files, t.filesAbout, "s3"],
  } as const;
  const services: ServiceHealth[] = ids.map((id) => {
    const [name, description, driver] = words[id];
    const { state, history } = kept[id];
    return {
      ...kept[id],
      id,
      name,
      description,
      art: <DriverLogo driver={driver} />,
      message:
        state === "down"
          ? t.refused
          : state === "degraded"
            ? t.slow
            : undefined,
      history: history.map((point) => ({
        ...point,
        note:
          point.state === "down"
            ? t.downNote
            : point.state === "degraded"
              ? t.slowNote
              : undefined,
      })),
    };
  });

  return (
    <div className="mx-auto grid max-w-5xl gap-3">
      <Panel title={t.marks}>
        <div className="flex flex-col gap-3 px-4 pb-3">
          <div className="flex flex-wrap gap-2">
            {states.map((state) => (
              <HealthStatus key={state} state={state} pill />
            ))}
          </div>
          <ul className="space-y-1">
            {services.map((service) => (
              <li
                key={service.id}
                className="flex items-center gap-2 rounded-[10px] bg-paper px-2.5 py-1.5 text-xs"
              >
                <HealthStatus
                  state={service.state}
                  name={service.name}
                  compact
                />
                <span className="min-w-0 truncate">{service.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
      <div className="@container">
        <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
          {services.slice(0, 2).map((service) => (
            <HealthCard
              {...service}
              key={service.id}
              checking={checking.includes(service.id as Id)}
              onCheck={() => check(service.id as Id)}
            />
          ))}
        </div>
      </div>
      <HealthList
        title={t.services}
        services={services}
        checking={checking}
        onCheck={(id) => check(id as Id)}
        onCheckAll={() => ids.forEach(check)}
      />
    </div>
  );
}
