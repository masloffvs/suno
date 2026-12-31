import { useId, useState } from "react";
import {
  Ban,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  History,
  LoaderCircle,
  Play,
  RotateCw,
} from "lucide-react";
import { Button } from "../atoms/Button";
import { useTickingNow } from "../hooks/use-ticking-now";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import { EmptyState } from "./EmptyState";
import { formatRunDuration, type JobRun } from "./job-run";

// A shape and a word of its own for each: colour only helps.
const looks = {
  queued: { Icon: Clock, color: "text-muted", spin: "" },
  running: {
    Icon: LoaderCircle,
    color: "text-info",
    spin: "motion-safe:animate-spin",
  },
  success: { Icon: CircleCheck, color: "text-success", spin: "" },
  failed: { Icon: CircleX, color: "text-danger", spin: "" },
  cancelled: { Icon: Ban, color: "text-muted", spin: "" },
};

const busyLook = "aria-disabled:cursor-default aria-disabled:opacity-60";

/** The error of a run: its first line, and all of it on demand. */
function RunError({ error }: { error: string }) {
  const id = useId();
  const { system } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1 min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="flex w-full min-w-0 items-center gap-1 rounded-md py-0.5 text-left text-danger"
        onClick={() => setOpen(!open)}
      >
        <ChevronRight
          size={13}
          aria-hidden="true"
          className={`shrink-0 motion-safe:transition-transform ${open ? "rotate-90" : ""}`}
        />
        <span className="shrink-0 font-medium">{system.jobs.error}</span>
        {!open && (
          <span className="truncate font-mono text-[11px]">
            {error.split("\n", 1)[0]}
          </span>
        )}
      </button>
      {open && (
        <pre
          id={id}
          // Reachable, so that the keyboard can scroll it.
          tabIndex={0}
          className="mt-1 max-h-48 overflow-auto rounded-[10px] bg-panel p-2 font-mono text-[11px] whitespace-pre-wrap wrap-anywhere"
        >
          {error}
        </pre>
      )}
    </div>
  );
}

/**
 * The history of a job: each run with its status, start, duration and error,
 * with «run now» and «retry». Runs are shown as given, so pass the newest
 * first. When a handler returns a promise its button waits for it, and a
 * rejection is shown above the list.
 */
export function JobRuns({
  label,
  runs,
  onRunNow,
  onRetry,
  utc = false,
}: {
  /** The visible heading, such as "Runs". */
  label: string;
  runs: readonly JobRun[];
  /** Adds the button that starts the job. */
  onRunNow?: () => unknown;
  /** Adds a button to failed and cancelled runs. */
  onRetry?: (run: JobRun) => unknown;
  /** Show the start times in UTC and not in the reader's own time. */
  utc?: boolean;
}) {
  const id = useId();
  const { system, number, date } = useLocale();
  const text = system.jobs;
  const counting = runs.some(
    (run) => run.status === "running" && run.durationMs === undefined,
  );
  const now = useTickingNow(counting ? 1000 : null);
  const [pending, setPending] = useState<readonly string[]>([]);
  const [refused, setRefused] = useState<string | null>(null);
  const year = new Date().getFullYear();

  /** `key` is the run being retried, or "" for «run now». */
  function ask(key: string, action: () => unknown) {
    if (pending.includes(key)) return;
    setPending((keys) => [...keys, key]);
    setRefused(null);
    new Promise((resolve) => resolve(action()))
      .catch((error: unknown) =>
        setRefused(error instanceof Error ? error.message : String(error)),
      )
      .finally(() =>
        setPending((keys) => keys.filter((item) => item !== key)),
      );
  }

  const starting = pending.includes("");

  return (
    <section
      aria-labelledby={id}
      className="@container card-surface w-full min-w-0 overflow-hidden bg-panel pb-2 text-xs"
    >
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2 pr-3 pl-4">
        <h2 id={id} className="min-w-0 truncate text-[13px] font-semibold">
          {label}
        </h2>
        {onRunNow && (
          <Button
            aria-disabled={starting || undefined}
            className={busyLook}
            onClick={() => ask("", onRunNow)}
          >
            {starting ? (
              <LoaderCircle
                size={13}
                aria-hidden="true"
                className="motion-safe:animate-spin"
              />
            ) : (
              <Play size={13} aria-hidden="true" />
            )}
            {starting ? text.starting : text.runNow}
          </Button>
        )}
      </header>
      {refused !== null && (
        <div className="px-2 pb-2">
          <Alert
            tone="danger"
            title={text.refused}
            onClose={() => setRefused(null)}
          >
            {refused}
          </Alert>
        </div>
      )}
      {runs.length === 0 ? (
        <EmptyState size="compact" icon={<History />} title={text.empty}>
          {text.emptyHelp}
        </EmptyState>
      ) : (
        <ul className="max-h-[60dvh] space-y-1 overflow-y-auto px-2 py-1">
          {runs.map((run) => {
            const { Icon, color, spin } = looks[run.status];
            const started = date(run.startedAt, {
              day: "numeric",
              month: "short",
              year:
                new Date(run.startedAt).getFullYear() === year
                  ? undefined
                  : "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              timeZone: utc ? "UTC" : undefined,
            });
            const duration =
              run.durationMs ??
              (run.status === "running" ? now - run.startedAt : undefined);
            const retrying = pending.includes(run.id);
            const retry =
              onRetry &&
              (run.status === "failed" || run.status === "cancelled");
            return (
              <li key={run.id} className="rounded-[14px] bg-paper px-3 py-2">
                <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 @xl:grid @xl:grid-cols-[7.5rem_minmax(0,1fr)_6rem_6.5rem]">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${color}`}
                  >
                    <Icon
                      size={14}
                      aria-hidden="true"
                      className={`shrink-0 ${spin}`}
                    />
                    {text.status[run.status]}
                  </span>
                  <span className="min-w-0 tabular-nums">
                    <span className="sr-only">{text.started}: </span>
                    <time dateTime={new Date(run.startedAt).toISOString()}>
                      {started}
                    </time>
                    {run.note && (
                      <span className="text-muted wrap-anywhere">
                        {" · "}
                        {run.note}
                      </span>
                    )}
                  </span>
                  <span className="text-muted tabular-nums @xl:text-right">
                    {duration !== undefined && (
                      <>
                        <span className="sr-only">{text.duration}: </span>
                        {formatRunDuration(duration, number)}
                      </>
                    )}
                  </span>
                  {retry && (
                    <Button
                      tone="secondary"
                      aria-disabled={retrying || undefined}
                      aria-label={`${retrying ? text.retrying : text.retry}: ${started}`}
                      className={`ml-auto @xl:justify-self-end ${busyLook}`}
                      onClick={() => ask(run.id, () => onRetry(run))}
                    >
                      <RotateCw
                        size={13}
                        aria-hidden="true"
                        className={
                          retrying ? "motion-safe:animate-spin" : undefined
                        }
                      />
                      {text.retry}
                    </Button>
                  )}
                </div>
                {run.error && <RunError error={run.error} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
