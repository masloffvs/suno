import { useEffect, useState } from "react";
import {
  defaultRotation,
  ProxyCheck,
  ProxyImport,
  ProxyPool,
  ProxyTable,
  RotationSettings,
  type ProxyServer,
} from "../src";

const countries = ["DE", "US", "NL", "PL", "FI", "GB"];
const errors = [
  "connection timed out",
  "407 proxy authentication required",
  "connection refused",
];

/** A made-up answer; addresses are from the ranges kept for documentation. */
function checked(proxy: ProxyServer, seed: number): ProxyServer {
  const dead = seed % 7 === 3;
  const slow = !dead && seed % 5 === 2;
  return {
    ...proxy,
    state: dead ? "down" : slow ? "degraded" : "up",
    country: countries[seed % countries.length],
    latencyMs: dead ? undefined : (slow ? 1400 : 90) + ((seed * 37) % 260),
    externalIp: dead ? undefined : `192.0.2.${(seed * 11) % 250}`,
    anonymity: dead ? undefined : seed % 4 ? "elite" : "anonymous",
    error: dead ? errors[seed % errors.length] : undefined,
    checkedAt: Date.now(),
  };
}

const initial: ProxyServer[] = Array.from({ length: 36 }, (_, i) => {
  const proxy: ProxyServer = {
    id: "p" + i,
    protocol: i % 3 === 0 ? "socks5" : "http",
    host: `203.0.113.${10 + i}`,
    port: i % 3 === 0 ? 1080 : 8080,
    username: "user" + (i % 4),
    password: "example-password",
    state: "unknown",
  };
  return i < 30 ? checked(proxy, i) : proxy;
});

const seedOf = (id: string) =>
  [...id].reduce((sum, c) => sum * 7 + c.charCodeAt(0), 0) % 1000;

export function ProxyDemo() {
  const [proxies, setProxies] = useState(initial);
  const [queue, setQueue] = useState<string[]>([]);
  const [batch, setBatch] = useState<string[]>([]);
  const [finished, setFinished] = useState<string[]>([]);
  const [rotation, setRotation] = useState(defaultRotation);

  useEffect(() => {
    if (!queue.length) return;
    const timer = setTimeout(() => {
      const [id, ...rest] = queue;
      setProxies((list) =>
        list.map((p) => (p.id === id ? checked(p, seedOf(id)) : p)),
      );
      setFinished((done) => [...done, id]);
      setQueue(rest);
    }, 180);
    return () => clearTimeout(timer);
  }, [queue]);

  function check(ids: string[]) {
    setBatch(ids);
    setFinished([]);
    setQueue(ids);
  }
  const remove = (ids: string[]) => {
    setProxies((list) => list.filter((p) => !ids.includes(p.id)));
    setQueue((list) => list.filter((id) => !ids.includes(id)));
    setFinished((list) => list.filter((id) => !ids.includes(id)));
    setBatch((list) => list.filter((id) => !ids.includes(id)));
  };
  const byId = new Map(proxies.map((p) => [p.id, p]));

  const pool = (name: string, description: string, list: ProxyServer[]) => {
    const alive = list.filter((p) => p.state === "up" || p.state === "degraded");
    const timed = alive.filter((p) => p.latencyMs !== undefined);
    return (
      <ProxyPool
        name={name}
        description={description}
        alive={alive.length}
        total={list.length}
        latencyMs={
          timed.length
            ? timed.reduce((sum, p) => sum + p.latencyMs!, 0) / timed.length
            : undefined
        }
        trafficBytes={alive.length * 187_000_000}
        requests={Array.from(
          { length: 12 },
          (_, i) => 40 + ((i * name.length * 13) % 60),
        )}
        countries={[
          ...new Set(alive.flatMap((p) => (p.country ? [p.country] : []))),
        ]}
        checking={list.some((p) => queue.includes(p.id))}
        onCheck={() => check(list.map((p) => p.id))}
      />
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        {pool("HTTP", "Парсинг каталога", proxies.filter((p) => p.protocol === "http"))}
        {pool("SOCKS5", "Фоновые задачи", proxies.filter((p) => p.protocol === "socks5"))}
        {pool("Германия", "Только DE", proxies.filter((p) => p.country === "DE"))}
      </div>
      <ProxyTable
        proxies={proxies}
        checking={new Set(queue)}
        onCheck={check}
        onRemove={remove}
      />
      <div className="grid items-start gap-3 @4xl:grid-cols-2">
        <ProxyImport
          existing={proxies}
          onImport={(added) =>
            setProxies((list) => [
              ...added.map((p) => ({
                ...p,
                id: crypto.randomUUID(),
                state: "unknown" as const,
              })),
              ...list,
            ])
          }
        />
        <ProxyCheck
          total={batch.length || proxies.length}
          results={finished.flatMap((id) => byId.get(id) ?? [])}
          running={queue.length > 0}
          onStart={() => check(proxies.map((p) => p.id))}
          onStop={() => setQueue([])}
          onRemoveDead={remove}
        />
      </div>
      <RotationSettings value={rotation} onChange={setRotation} />
    </div>
  );
}
