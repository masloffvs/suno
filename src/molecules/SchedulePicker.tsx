import { useId, useRef } from "react";
import { Input } from "../atoms/Input";
import { Segments } from "../atoms/Segments";
import { useTickingNow } from "../hooks/use-ticking-now";
import { useLocale } from "../i18n";
import { Field } from "./Field";
import {
  describeSchedule,
  emptySchedule,
  nextRuns,
  scheduleKinds,
  scheduleProblem,
  scheduleToCron,
  type Schedule,
  type ScheduleKind,
} from "./schedule";

/** Monday first. */
const week = [1, 2, 3, 4, 5, 6, 0];

/** What a kind starts with, keeping what can be kept of the previous one. */
function starting(kind: ScheduleKind, previous: Schedule): Schedule {
  const next = emptySchedule(kind);
  if ("time" in next && "time" in previous)
    return { ...next, time: previous.time };
  if (next.kind === "cron")
    return {
      ...next,
      expression: scheduleToCron(previous) ?? next.expression,
    };
  return next;
}

const toNumber = (text: string) => (text ? Number(text) : NaN);
const shown = (value: number) => (Number.isFinite(value) ? value : "");

/**
 * Chooses when something repeats: every N minutes, hourly, daily, weekly or by
 * a cron expression, says it in words and shows the next runs. It has no
 * surface of its own: put it on a panel. `scheduleProblem(value)` tells whether
 * the value can be saved.
 */
export function SchedulePicker({
  label,
  value,
  onChange,
  utc = false,
  upcoming = 5,
}: {
  /** Accessible name, such as "Refresh". */
  label?: string;
  value: Schedule;
  onChange: (value: Schedule) => void;
  /** The times are UTC, as on most servers, and not the reader's own. */
  utc?: boolean;
  /** How many next runs to show; 0 hides them. */
  upcoming?: number;
}) {
  const id = useId();
  const locale = useLocale();
  const { system, date } = locale;
  const text = system.schedule;
  const now = useTickingNow(60_000);
  // What was set in the other modes, for the way back.
  const drafts = useRef<Partial<Record<ScheduleKind, Schedule>>>({});

  const problem = scheduleProblem(value);
  const error = problem && text.problems[problem];
  const words = describeSchedule(value, locale);
  const runs = upcoming > 0 ? nextRuns(value, upcoming, now, { utc }) : [];
  const year = new Date(now).getFullYear();

  const kindNames = scheduleKinds.map((kind) => text.kinds[kind]);

  function pick(kind: ScheduleKind) {
    if (kind === value.kind) return;
    drafts.current[value.kind] = value;
    onChange(drafts.current[kind] ?? starting(kind, value));
  }

  const weekday = (day: number, width: "short" | "long") =>
    // The 1st of January 2023 was a Sunday.
    date(Date.UTC(2023, 0, 1 + day), { weekday: width, timeZone: "UTC" });

  function timeField(time: string, set: (time: string) => void) {
    return (
      <Field label={text.time} error={problem === "time" && error}>
        {(control) => (
          <Input
            {...control}
            type="time"
            className="max-w-40 tabular-nums"
            value={time}
            onChange={(event) => set(event.target.value)}
          />
        )}
      </Field>
    );
  }

  function inputs() {
    switch (value.kind) {
      case "every":
        return (
          <Field
            label={text.minutes}
            error={problem === "interval" && error}
            hint={!problem && 1440 % value.minutes !== 0 && text.uneven}
          >
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={1}
                max={1440}
                className="max-w-40 tabular-nums"
                value={shown(value.minutes)}
                onChange={(event) =>
                  onChange({
                    ...value,
                    minutes: toNumber(event.target.value),
                  })
                }
              />
            )}
          </Field>
        );
      case "hourly":
        return (
          <Field label={text.minute} error={problem === "minute" && error}>
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                className="max-w-40 tabular-nums"
                value={shown(value.minute)}
                onChange={(event) =>
                  onChange({ ...value, minute: toNumber(event.target.value) })
                }
              />
            )}
          </Field>
        );
      case "daily":
        return timeField(value.time, (time) => onChange({ ...value, time }));
      case "weekly":
        return (
          <div className="grid gap-3">
            <div
              role="group"
              aria-labelledby={id + "days"}
              aria-describedby={id + "days-note"}
              className="grid gap-1.5"
            >
              <p id={id + "days"}>{text.days}</p>
              <div className="grid max-w-sm grid-cols-7 gap-1">
                {week.map((day) => {
                  const on = value.days.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={on}
                      aria-label={weekday(day, "long")}
                      className={`h-8 min-w-0 rounded-[10px] capitalize ${on ? "bg-leaf/20 font-semibold forced-colors:border" : "bg-paper text-muted hover:text-ink"}`}
                      onClick={() =>
                        onChange({
                          ...value,
                          days: on
                            ? value.days.filter((item) => item !== day)
                            : [...value.days, day].sort((a, b) => a - b),
                        })
                      }
                    >
                      {weekday(day, "short")}
                    </button>
                  );
                })}
              </div>
              <p
                id={id + "days-note"}
                aria-live="polite"
                className="text-danger empty:hidden"
              >
                {problem === "days" && error}
              </p>
            </div>
            {timeField(value.time, (time) => onChange({ ...value, time }))}
          </div>
        );
      case "cron":
        return (
          <Field
            label={text.expression}
            error={error}
            hint={text.expressionHint}
          >
            {(control) => (
              <Input
                {...control}
                className="font-mono"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="* * * * *"
                value={value.expression}
                onChange={(event) =>
                  onChange({ ...value, expression: event.target.value })
                }
              />
            )}
          </Field>
        );
    }
  }

  return (
    <div
      role="group"
      aria-label={label ?? text.label}
      className="grid min-w-0 gap-3 text-xs"
    >
      <Segments
        label={text.mode}
        values={kindNames}
        value={text.kinds[value.kind]}
        onChange={(name) => pick(scheduleKinds[kindNames.indexOf(name)]!)}
      />
      {inputs()}
      {/* Always there: a live region is only heard if it existed before. */}
      <div className={words ? "rounded-[14px] bg-paper p-3" : ""}>
        <p
          aria-live="polite"
          className="text-[13px] font-semibold wrap-anywhere"
        >
          {words}
        </p>
        {runs.length > 0 && (
          <>
            <p id={id + "next"} className="mt-2 text-muted">
              {text.next} · {utc ? text.utc : text.local}
            </p>
            <ol
              aria-labelledby={id + "next"}
              className="mt-1 grid gap-0.5 tabular-nums"
            >
              {runs.map((run) => (
                <li key={run.getTime()}>
                  <time dateTime={run.toISOString()}>
                    {date(run, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: run.getFullYear() === year ? undefined : "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                      timeZone: utc ? "UTC" : undefined,
                    })}
                  </time>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
