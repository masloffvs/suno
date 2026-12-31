import { useId } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { uptimeShare, type ServiceHealth } from "./health";
import {
  formatLatency,
  formatUptime,
  healthLooks,
  useCheckNews,
} from "./health-look";
import { HealthStatus } from "./HealthStatus";
import { Stats } from "./Stats";
import { UptimeStrip } from "./UptimeStrip";

export type HealthCardProps = Omit<ServiceHealth, "id"> & {
  /** Without it there is no button to check. */
  onCheck?: () => void;
  /** A check is under way. */
  checking?: boolean;
};

/** One service: its state, how fast and how reliably it answers. */
export function HealthCard({
  name,
  state,
  description,
  art,
  latencyMs,
  history,
  uptime = history && uptimeShare(history),
  checkedAt,
  message,
  onCheck,
  checking = false,
}: HealthCardProps) {
  const id = useId();
  const { system, number, date } = useLocale();
  const text = system.health;
  const news = useCheckNews(
    checking,
    text.checking,
    `${name}: ${text.states[state]}`,
  );
  return (
    <section
      aria-labelledby={id}
      aria-busy={checking}
      className="card-surface flex min-w-0 flex-col gap-3 overflow-hidden bg-panel p-4"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {art && (
          <div aria-hidden="true" className="w-12 shrink-0 [&>*]:h-auto [&>*]:w-full">
            {art}
          </div>
        )}
        <div className="min-w-0 flex-1 basis-32">
          <h2 id={id} className="truncate text-[13px] font-semibold">
            {name}
          </h2>
          {description && (
            <p className="truncate text-xs text-muted">{description}</p>
          )}
        </div>
        <HealthStatus state={state} pill />
      </header>
      {message && (
        <p
          className={`rounded-xl px-3 py-2 text-xs wrap-anywhere ${healthLooks[state].tint}`}
        >
          {message}
        </p>
      )}
      <Stats
        items={[
          {
            label: text.latency,
            value:
              latencyMs === undefined ? "—" : formatLatency(latencyMs, number),
          },
          {
            label: text.uptime,
            value: uptime === undefined ? "—" : formatUptime(uptime, number),
          },
        ]}
      />
      {history && (
        <UptimeStrip label={text.history(name)} history={history} />
      )}
      {/* At the bottom, so that cards side by side line up. */}
      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          {checkedAt === undefined
            ? text.neverChecked
            : text.checked(
                date(new Date(checkedAt), {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                }),
              )}
        </p>
        {onCheck && (
          <Button
            tone="secondary"
            // Not disabled: the focus stays while the check runs.
            aria-disabled={checking || undefined}
            className="ml-auto aria-disabled:cursor-default aria-disabled:opacity-60"
            onClick={checking ? undefined : onCheck}
          >
            <RotateCw
              size={13}
              aria-hidden="true"
              className={checking ? "motion-safe:animate-spin" : ""}
            />
            {checking ? text.checking : text.check}
          </Button>
        )}
      </footer>
      <p role="status" className="sr-only">
        {news}
      </p>
    </section>
  );
}
