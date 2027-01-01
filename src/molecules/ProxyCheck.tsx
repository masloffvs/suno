import { useId } from "react";
import { Play, Square, Trash2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { formatLatency } from "./health-look";
import { HealthStatus } from "./HealthStatus";
import type { ProxyServer } from "./proxy";
import { Stats } from "./Stats";

/**
 * A check of many proxies as it goes: how far it is, what works and why the
 * rest does not. The checking itself is the server's work.
 */
export function ProxyCheck({
  total,
  results,
  running,
  onStart,
  onStop,
  onRemoveDead,
}: {
  /** How many are to be checked. */
  total: number;
  /** The ones checked so far, in the order they finished. */
  results: readonly ProxyServer[];
  running: boolean;
  onStart: () => void;
  onStop: () => void;
  onRemoveDead?: (ids: string[]) => void;
}) {
  const { system, number } = useLocale();
  const text = system.proxy;
  const id = useId();
  const done = Math.min(results.length, total);
  const dead = results.filter((p) => p.state === "down");
  const alive = results.filter(
    (p) => p.state === "up" || p.state === "degraded",
  );
  const timed = alive.filter((p) => p.latencyMs !== undefined);
  const average = timed.length
    ? timed.reduce((sum, p) => sum + p.latencyMs!, 0) / timed.length
    : undefined;
  const reasons = new Map<string, number>();
  for (const proxy of dead) {
    const reason = proxy.error ?? text.noReason;
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  const share = total ? done / total : 0;

  return (
    <section
      aria-labelledby={id}
      aria-busy={running}
      className="@container card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="text-[13px] font-semibold">
          {text.checkTitle}
        </h2>
        <div className="flex gap-1.5">
          {onRemoveDead && !running && dead.length > 0 && (
            <Button
              tone="secondary"
              onClick={() => onRemoveDead(dead.map((p) => p.id))}
            >
              <Trash2 size={13} />
              {text.removeDead(dead.length)}
            </Button>
          )}
          {running ? (
            <Button key="stop" tone="secondary" onClick={onStop}>
              <Square size={12} />
              {text.stop}
            </Button>
          ) : (
            <Button key="start" disabled={!total} onClick={onStart}>
              <Play size={13} />
              {text.start(total)}
            </Button>
          )}
        </div>
      </header>
      <div
        role="progressbar"
        aria-label={text.checkTitle}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="h-1.5 overflow-hidden rounded-full bg-line"
      >
        <div
          className="h-full rounded-full bg-leaf motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: share * 100 + "%" }}
        />
      </div>
      <Stats
        items={[
          {
            label: text.done,
            value: number(done),
            note: `/ ${number(total)}`,
          },
          { label: text.alive, value: number(alive.length) },
          { label: text.dead, value: number(dead.length) },
          {
            label: text.averageLatency,
            value:
              average === undefined ? "—" : formatLatency(average, number),
          },
        ]}
      />
      {reasons.size > 0 && (
        <div>
          <h3 className="mb-1 text-muted">{text.reasons}</h3>
          <ul className="space-y-1">
            {[...reasons]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map(([reason, count]) => (
                <li
                  key={reason}
                  className="flex justify-between gap-3 rounded-lg bg-danger/12 px-2.5 py-1"
                >
                  <span className="truncate">{reason}</span>
                  <b className="tabular-nums">{number(count)}</b>
                </li>
              ))}
          </ul>
        </div>
      )}
      {results.length > 0 && (
        <div>
          <h3 className="mb-1 text-muted">{text.latest}</h3>
          <ul className="divide-y divide-line">
            {results
              .slice(-5)
              .reverse()
              .map((p) => (
                <li key={p.id} className="flex items-center gap-2 py-1">
                  <HealthStatus
                    compact
                    state={p.state}
                    label={text.states[p.state]}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono">
                    {p.host}:{p.port}
                  </span>
                  {p.anonymity && (
                    <span className="hidden text-muted @sm:inline">
                      {text.anonymity[p.anonymity]}
                    </span>
                  )}
                  {p.externalIp && (
                    <span className="hidden font-mono text-muted @md:inline">
                      {p.externalIp}
                    </span>
                  )}
                  <span className="w-16 text-right tabular-nums">
                    {p.latencyMs === undefined
                      ? "—"
                      : formatLatency(p.latencyMs, number)}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}
