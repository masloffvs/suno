import type { ReactNode } from "react";
import { Activity, RotateCw } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";
import { EmptyState } from "./EmptyState";
import { uptimeShare, worstState, type ServiceHealth } from "./health";
import {
  formatLatency,
  formatUptime,
  healthLooks,
  useCheckNews,
} from "./health-look";
import { HealthStatus } from "./HealthStatus";
import { ListPanel } from "./ListPanel";
import { UptimeStrip } from "./UptimeStrip";

export type HealthListProps = {
  title: string;
  /** When the page or the tab above already says it. */
  hideTitle?: boolean;
  services: readonly ServiceHealth[];
  /** Adds a button to each row. */
  onCheck?: (id: string) => void;
  /** Adds a button for the whole list. */
  onCheckAll?: () => void;
  /** Ids of the services being checked. */
  checking?: readonly string[];
  footer?: ReactNode;
  /** Takes all the width. */
  fluid?: boolean;
};

/** Several services with their histories, for a storage or a project page. */
export function HealthList({
  title,
  hideTitle,
  services,
  onCheck,
  onCheckAll,
  checking = [],
  footer,
  fluid,
}: HealthListProps) {
  const { system, number } = useLocale();
  const text = system.health;
  const busy = checking.length > 0;
  const worst = worstState(services.map((service) => service.state));
  // What is wrong, counted; or one line that nothing is.
  const summary =
    worst === "up"
      ? text.allUp
      : (["down", "degraded", "unknown"] as const)
          .flatMap((state) => {
            const count = services.filter((s) => s.state === state).length;
            return count ? [`${text.states[state]}: ${number(count)}`] : [];
          })
          .join(" · ");
  const news = useCheckNews(busy, text.checking, summary);

  return (
    <ListPanel
      title={title}
      hideTitle={hideTitle}
      count={services.length}
      fluid={fluid}
      footer={footer}
      actions={
        onCheckAll && services.length
          ? [
              {
                label: text.checkAll,
                icon: (
                  <RotateCw
                    size={13}
                    aria-hidden="true"
                    className={busy ? "motion-safe:animate-spin" : ""}
                  />
                ),
                primary: true,
                // Not disabled: the focus stays while the checks run.
                onSelect: () => {
                  if (!busy) onCheckAll();
                },
              },
            ]
          : []
      }
    >
      <p role="status" className="sr-only">
        {news}
      </p>
      {!services.length ? (
        <EmptyState size="compact" title={text.empty} icon={<Activity />} />
      ) : (
        <>
          <div className="px-4 pb-2">
            <HealthStatus state={worst} label={summary} />
          </div>
          <ul className="space-y-1.5 px-2 pb-2">
            {services.map((service) => (
              <Row
                key={service.id}
                service={service}
                checking={checking.includes(service.id)}
                onCheck={onCheck && (() => onCheck(service.id))}
              />
            ))}
          </ul>
        </>
      )}
    </ListPanel>
  );
}

function Row({
  service: {
    name,
    state,
    description,
    art,
    latencyMs,
    history,
    uptime = history && uptimeShare(history),
    message,
  },
  checking,
  onCheck,
}: {
  service: ServiceHealth;
  checking: boolean;
  onCheck?: () => void;
}) {
  const { system, number } = useLocale();
  const text = system.health;
  return (
    // Narrow: name, figures, bars under each other. Wide: one line of columns.
    <li
      aria-busy={checking}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-2xl bg-paper px-3 py-2.5 @2xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_8.5rem_auto]"
    >
      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-2.5">
        {art && (
          <div aria-hidden="true" className="w-9 shrink-0 [&>*]:h-auto [&>*]:w-full">
            {art}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-xs font-semibold">{name}</h3>
          {description && (
            <p className="truncate text-[11px] text-muted">{description}</p>
          )}
          {message && (
            <p
              className={`text-[11px] wrap-anywhere ${healthLooks[state].text}`}
            >
              {message}
            </p>
          )}
        </div>
      </div>
      <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 @2xl:col-span-1 @2xl:col-start-3 @2xl:row-start-1 @2xl:flex-col @2xl:items-start">
        <HealthStatus state={state} />
        <dl className="flex flex-wrap gap-x-2 text-[11px] whitespace-nowrap tabular-nums">
          {latencyMs !== undefined && (
            <div>
              <dt className="sr-only">{text.latency}</dt>
              <dd>{formatLatency(latencyMs, number)}</dd>
            </div>
          )}
          {uptime !== undefined && (
            <div title={text.uptime} className="text-muted">
              <dt className="sr-only">{text.uptime}</dt>
              <dd>{formatUptime(uptime, number)}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="col-span-2 min-w-0 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1">
        {history && (
          <UptimeStrip
            size="compact"
            label={text.history(name)}
            history={history}
          />
        )}
      </div>
      {onCheck && (
        <div className="col-start-2 row-start-1 @2xl:col-start-4">
          <IconButton
            label={text.checkOne(name)}
            aria-disabled={checking || undefined}
            onClick={checking ? undefined : onCheck}
          >
            <RotateCw
              size={13}
              aria-hidden="true"
              className={checking ? "motion-safe:animate-spin" : ""}
            />
          </IconButton>
        </div>
      )}
    </li>
  );
}
