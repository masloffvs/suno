import { RotateCw, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { Button } from "../atoms/Button";
import { Switch } from "../atoms/Switch";
import { useRowTasks } from "../hooks/use-access-rows";
import { useTickingNow } from "../hooks/use-ticking-now";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import { EmptyState } from "./EmptyState";
import { ListPanel } from "./ListPanel";
import {
  certificateState,
  daysLeft,
  type Certificate,
} from "./reverse-proxy";

const looks = {
  ok: { Icon: ShieldCheck, text: "text-success", tint: "" },
  soon: { Icon: ShieldAlert, text: "text-warning", tint: "bg-warning/12" },
  expired: { Icon: ShieldX, text: "text-danger", tint: "bg-danger/12" },
};

/** TLS certificates, the ones about to run out first. */
export function CertificateList({
  certificates,
  onRenew,
  onAutoRenew,
}: {
  certificates: readonly Certificate[];
  onRenew?: (id: string) => unknown;
  onAutoRenew?: (id: string, on: boolean) => unknown;
}) {
  const { system, date } = useLocale();
  const text = system.reverseProxy;
  const tasks = useRowTasks(certificates.map((item) => item.id));
  const now = useTickingNow(60_000);
  const sorted = [...certificates].sort((a, b) => a.expiresAt - b.expiresAt);
  return (
    <ListPanel title={text.certificates} count={certificates.length} fluid>
      <div ref={tasks.region} tabIndex={-1} className="min-w-0 text-xs">
        {tasks.failure && (
          <div className="px-3 pb-2">
            <Alert
              tone="danger"
              title={tasks.failure.title}
              onClose={tasks.dismiss}
            >
              {tasks.failure.reason}
            </Alert>
          </div>
        )}
        {!sorted.length && (
          <EmptyState size="compact" title={text.noCertificates} />
        )}
        <ul className="space-y-1 px-2 pb-2">
          {sorted.map((item) => {
            const state = certificateState(item.expiresAt, now);
            const { Icon, text: color, tint } = looks[state];
            const busy = tasks.busy.has(item.id);
            return (
              <li
                key={item.id}
                aria-busy={busy}
                className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-2.5 py-2 ${tint}`}
              >
                <Icon size={16} aria-hidden="true" className={color} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate font-medium">{item.domain}</p>
                  <p className="truncate text-[11px] text-muted">
                    {item.issuer && `${item.issuer} · `}
                    {text.until(
                      date(item.expiresAt, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }),
                    )}
                  </p>
                  {item.error && (
                    <p className="text-[11px] text-danger wrap-anywhere">
                      {item.error}
                    </p>
                  )}
                </div>
                <span className={`whitespace-nowrap tabular-nums ${color}`}>
                  {state === "expired"
                    ? text.expired
                    : text.daysLeft(daysLeft(item.expiresAt, now))}
                </span>
                {onAutoRenew && (
                  <label className="flex items-center gap-1.5 text-muted">
                    {text.autoRenew}
                    <Switch
                      label={`${text.autoRenew}: ${item.domain}`}
                      checked={item.autoRenew}
                      onChange={(on) =>
                        tasks.run(
                          item.id,
                          text.autoRenewFailed(item.domain),
                          () => onAutoRenew(item.id, on),
                        )
                      }
                    />
                  </label>
                )}
                {onRenew && (
                  <Button
                    tone="secondary"
                    aria-disabled={busy || undefined}
                    onClick={() => {
                      if (!busy)
                        tasks.run(
                          item.id,
                          text.renewFailed(item.domain),
                          () => onRenew(item.id),
                        );
                    }}
                  >
                    <RotateCw
                      size={13}
                      aria-hidden="true"
                      className={busy ? "motion-safe:animate-spin" : ""}
                    />
                    {text.renew}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </ListPanel>
  );
}
