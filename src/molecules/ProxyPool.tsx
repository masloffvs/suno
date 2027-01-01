import { useId } from "react";
import { RotateCw, Settings2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { Sparkline } from "../atoms/Sparkline";
import { useLocale } from "../i18n";
import { formatBytes } from "../widgets/format-bytes";
import { formatLatency } from "./health-look";
import { Meters } from "./Meters";
import { Stats } from "./Stats";

export type ProxyPoolProps = {
  name: string;
  description?: string;
  alive: number;
  total: number;
  /** Average over the working ones. */
  latencyMs?: number;
  trafficBytes?: number;
  /** Requests over time, oldest first. */
  requests?: readonly number[];
  /** Two-letter codes. */
  countries?: readonly string[];
  checking?: boolean;
  onCheck?: () => void;
  onOpen?: () => void;
};

/** One pool of proxies at a glance. */
export function ProxyPool({
  name,
  description,
  alive,
  total,
  latencyMs,
  trafficBytes,
  requests,
  countries = [],
  checking = false,
  onCheck,
  onOpen,
}: ProxyPoolProps) {
  const id = useId();
  const { system, number } = useLocale();
  const text = system.proxy;
  const share = total ? alive / total : 0;
  return (
    <section
      aria-labelledby={id}
      aria-busy={checking}
      className="card-surface flex min-w-0 flex-col gap-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <header className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={id} className="truncate text-[13px] font-semibold">
            {name}
          </h2>
          {description && (
            <p className="truncate text-muted">{description}</p>
          )}
        </div>
        {requests && requests.length > 1 && (
          <span title={text.requests} className="text-leaf">
            <Sparkline values={[...requests]} />
          </span>
        )}
      </header>
      <Meters
        items={[
          {
            label: text.alive,
            value: alive,
            max: total,
            text: `${number(alive)} / ${number(total)}`,
            tone: share < 0.25 ? "danger" : share < 0.6 ? "warning" : undefined,
          },
        ]}
      />
      <Stats
        items={[
          {
            label: text.averageLatency,
            value:
              latencyMs === undefined
                ? "—"
                : formatLatency(latencyMs, number),
          },
          {
            label: text.traffic,
            value:
              trafficBytes === undefined
                ? "—"
                : formatBytes(trafficBytes, number),
          },
        ]}
      />
      {countries.length > 0 && (
        <ul aria-label={text.country} className="flex flex-wrap gap-1">
          {countries.slice(0, 8).map((item) => (
            <li key={item} className="rounded-full bg-line px-2 py-0.5">
              {item}
            </li>
          ))}
          {countries.length > 8 && (
            <li className="px-1 py-0.5 text-muted">
              +{number(countries.length - 8)}
            </li>
          )}
        </ul>
      )}
      {(onCheck || onOpen) && (
        <footer className="mt-auto flex flex-wrap justify-end gap-1.5">
          {onCheck && (
            <Button
              tone="secondary"
              aria-disabled={checking || undefined}
              onClick={checking ? undefined : onCheck}
            >
              <RotateCw
                size={13}
                aria-hidden="true"
                className={checking ? "motion-safe:animate-spin" : ""}
              />
              {text.check}
            </Button>
          )}
          {onOpen && (
            <Button tone="secondary" onClick={onOpen}>
              <Settings2 size={13} />
              {text.open}
            </Button>
          )}
        </footer>
      )}
    </section>
  );
}
