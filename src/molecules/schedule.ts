import type { Locale } from "../i18n/define-locale";

/** When something repeats. Plain data, to keep in state and store. */
export type Schedule =
  /** Counted from midnight, so it starts again every day. 1 to 1440. */
  | { kind: "every"; minutes: number }
  | { kind: "hourly"; minute: number }
  /** `time` is "HH:MM", as `<input type="time">` gives it. */
  | { kind: "daily"; time: string }
  /** `days` count from Sunday, 0 to 6. */
  | { kind: "weekly"; days: readonly number[]; time: string }
  /** Five fields: minute, hour, day of month, month, day of week. */
  | { kind: "cron"; expression: string };

export type ScheduleKind = Schedule["kind"];

export const scheduleKinds: readonly ScheduleKind[] = [
  "every",
  "hourly",
  "daily",
  "weekly",
  "cron",
];

export function emptySchedule(kind: ScheduleKind = "daily"): Schedule {
  switch (kind) {
    case "every":
      return { kind, minutes: 15 };
    case "hourly":
      return { kind, minute: 0 };
    case "daily":
      return { kind, time: "09:00" };
    case "weekly":
      return { kind, days: [1], time: "09:00" };
    case "cron":
      return { kind, expression: "0 9 * * 1-5" };
  }
}

export type CronField = "minute" | "hour" | "day" | "month" | "weekday";

/** A parsed expression. Each list is sorted and has no repeats. */
export type Cron = {
  minutes: number[];
  hours: number[];
  days: number[];
  months: number[];
  /** 0 is Sunday; 7 in the expression is folded into it. */
  weekdays: number[];
  /**
   * The rule of cron for the two day fields: when neither starts with `*`, a
   * date matches if either of them does; otherwise it has to match both.
   */
  either: boolean;
};

const monthNames = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const dayNames = "sun mon tue wed thu fri sat".split(" ");

const fields: {
  name: CronField;
  min: number;
  max: number;
  names?: string[];
}[] = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: monthNames },
  { name: "weekday", min: 0, max: 7, names: dayNames },
];

/** One field: a list of `*`, `a`, `a-b`, each with an optional `/step`. */
function parseField(
  text: string,
  { min, max, names }: (typeof fields)[number],
): number[] | null {
  const read = (word: string) => {
    if (/^\d+$/.test(word)) return Number(word);
    const at = names?.indexOf(word.toLowerCase()) ?? -1;
    return at < 0 ? NaN : at + min;
  };
  const found = new Set<number>();
  for (const item of text.split(",")) {
    const match = /^(\*|\w+(?:-\w+)?)(?:\/(\d+))?$/.exec(item);
    if (!match) return null;
    const [, range, stepText] = match;
    const step = stepText === undefined ? 1 : Number(stepText);
    // A step longer than the field would silently mean «only the first».
    if (step < 1 || step > max - min + 1) return null;
    let from = min;
    let to = max;
    if (range !== "*") {
      const [first, last] = range!.split("-");
      from = read(first!);
      // «5/10» runs from 5 to the end of the field.
      to =
        last !== undefined
          ? read(last)
          : stepText === undefined
            ? from
            : max;
    }
    if (!(from >= min && to <= max && from <= to)) return null;
    for (let value = from; value <= to; value += step) found.add(value);
  }
  return [...found].sort((a, b) => a - b);
}

/** Reads a five-field expression, or says which part of it is wrong. */
export function parseCron(
  expression: string,
): Cron | { error: "fields" | CronField } {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return { error: "fields" };
  const values: number[][] = [];
  for (const [index, field] of fields.entries()) {
    const list = parseField(parts[index]!, field);
    if (!list) return { error: field.name };
    values.push(list);
  }
  const [minutes, hours, days, months, weekdays] = values as [
    number[],
    number[],
    number[],
    number[],
    number[],
  ];
  return {
    minutes,
    hours,
    days,
    months,
    weekdays: [...new Set(weekdays.map((day) => day % 7))].sort(
      (a, b) => a - b,
    ),
    either: !parts[2]!.startsWith("*") && !parts[4]!.startsWith("*"),
  };
}

/** The 30th of February and the like: no year has such a date. */
function neverRuns({ either, days, months }: Cron) {
  const longest = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return !either && !months.some((month) => days[0]! <= longest[month - 1]!);
}

export type ScheduleProblem =
  | "interval"
  | "minute"
  | "time"
  | "days"
  | "fields"
  | "never"
  | `bad-${CronField}`;

const whole = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;
const isTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

/** What keeps a schedule from being used, or `null`. */
export function scheduleProblem(schedule: Schedule): ScheduleProblem | null {
  switch (schedule.kind) {
    case "every":
      return whole(schedule.minutes, 1, 1440) ? null : "interval";
    case "hourly":
      return whole(schedule.minute, 0, 59) ? null : "minute";
    case "daily":
      return isTime(schedule.time) ? null : "time";
    case "weekly":
      if (
        !schedule.days.length ||
        !schedule.days.every((day) => whole(day, 0, 6))
      )
        return "days";
      return isTime(schedule.time) ? null : "time";
    case "cron": {
      const cron = parseCron(schedule.expression);
      if ("error" in cron)
        return cron.error === "fields" ? "fields" : `bad-${cron.error}`;
      return neverRuns(cron) ? "never" : null;
    }
  }
}

/**
 * The same schedule as a cron expression, for a backend that wants one.
 * `null` if it is not valid or cron cannot say it, such as every 90 minutes.
 */
export function scheduleToCron(schedule: Schedule): string | null {
  if (scheduleProblem(schedule)) return null;
  switch (schedule.kind) {
    case "every": {
      const { minutes } = schedule;
      if (minutes < 60)
        return 60 % minutes
          ? null
          : `${minutes === 1 ? "*" : `*/${minutes}`} * * * *`;
      const hours = minutes / 60;
      if (minutes % 60 || 24 % hours) return null;
      if (hours === 24) return "0 0 * * *";
      return `0 ${hours === 1 ? "*" : `*/${hours}`} * * *`;
    }
    case "hourly":
      return `${schedule.minute} * * * *`;
    case "daily":
    case "weekly": {
      const [hour, minute] = schedule.time.split(":").map(Number);
      const days =
        schedule.kind === "daily"
          ? "*"
          : [...new Set(schedule.days)].sort((a, b) => a - b).join(",");
      return `${minute} ${hour} * * ${days}`;
    }
    case "cron":
      return schedule.expression.trim().replace(/\s+/g, " ");
  }
}

/** A moment by its wall clock, in UTC or in the local time of the machine. */
function at(
  utc: boolean,
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
) {
  return utc
    ? Date.UTC(year, month, day, hour, minute)
    : new Date(year, month, day, hour, minute).getTime();
}

/**
 * The next `count` runs strictly after `from`, soonest first; `[]` for a
 * schedule with a problem. Times are local unless `utc` is set. In local time
 * a clock time that is skipped by daylight saving runs right after the jump,
 * and one that happens twice runs once; «every N minutes» keeps its pace.
 */
export function nextRuns(
  schedule: Schedule,
  count: number,
  from: Date | number = Date.now(),
  { utc = false }: { utc?: boolean } = {},
): Date[] {
  const runs: Date[] = [];
  if (count < 1 || scheduleProblem(schedule)) return runs;
  const start = new Date(from);
  const year = utc ? start.getUTCFullYear() : start.getFullYear();
  const month = utc ? start.getUTCMonth() : start.getMonth();
  const date = utc ? start.getUTCDate() : start.getDate();
  let last = start.getTime();
  /** Keeps a time that is later than everything so far. */
  const add = (time: number) => {
    if (time <= last || runs.length >= count) return;
    last = time;
    runs.push(new Date(time));
  };

  if (schedule.kind === "every") {
    const step = schedule.minutes * 60_000;
    for (let i = 0; runs.length < count; i++) {
      const midnight = at(utc, year, month, date + i);
      const end = at(utc, year, month, date + i + 1);
      // Once a day stays once, even on a day of 25 hours.
      if (schedule.minutes === 1440) add(midnight);
      else
        for (let t = midnight; t < end && runs.length < count; t += step) add(t);
    }
    return runs;
  }

  const cron = parseCron(scheduleToCron(schedule)!) as Cron;
  // 400 years: after that the calendar repeats itself.
  for (let i = 0; i < 4800 && runs.length < count; i++) {
    const y = year + Math.floor((month + i) / 12);
    const m = (month + i) % 12;
    if (!cron.months.includes(m + 1)) continue;
    const length = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (let d = i ? 1 : date; d <= length && runs.length < count; d++) {
      const byDate = cron.days.includes(d);
      const byWeekday = cron.weekdays.includes(
        new Date(Date.UTC(y, m, d)).getUTCDay(),
      );
      if (cron.either ? !byDate && !byWeekday : !byDate || !byWeekday) continue;
      for (const hour of cron.hours)
        for (const minute of cron.minutes) {
          if (runs.length >= count) return runs;
          add(at(utc, y, m, d, hour, minute));
        }
    }
  }
  return runs;
}

/** «1–5, 15»: three or more in a row are folded. */
function fold(values: number[], name: (value: number) => string) {
  const out: string[] = [];
  for (let i = 0; i < values.length; ) {
    let j = i;
    while (values[j + 1] === values[j]! + 1) j++;
    if (j - i >= 2) out.push(`${name(values[i]!)}–${name(values[j]!)}`);
    else for (let k = i; k <= j; k++) out.push(name(values[k]!));
    i = j + 1;
  }
  return out;
}

/** The step, if the values go evenly through a whole circle of `size`. */
function step(values: number[], size: number) {
  const by = size / values.length;
  return Number.isInteger(by) && values.every((value, i) => value === i * by)
    ? by
    : 0;
}

/**
 * The schedule in words, such as «On weekdays at 9:00 AM», in the language of
 * `useLocale()`. An empty string if the schedule has a problem.
 */
export function describeSchedule(
  schedule: Schedule,
  { code, system, date }: Pick<Locale, "code" | "system" | "date">,
): string {
  if (scheduleProblem(schedule)) return "";
  const words = system.schedule.words;
  const sentence = (text: string) =>
    text.charAt(0).toLocaleUpperCase(code) + text.slice(1);

  if (schedule.kind === "every") {
    const { minutes } = schedule;
    return sentence(
      minutes % 60
        ? words.everyMinutes(minutes)
        : words.everyHours(minutes / 60),
    );
  }

  const cron = parseCron(scheduleToCron(schedule)!) as Cron;
  const { minutes, hours, days, months, weekdays } = cron;
  const list = (items: string[]) => new Intl.ListFormat(code).format(items);
  const two = (value: number) => String(value).padStart(2, "0");
  const time = (hour: number, minute: number) =>
    date(Date.UTC(2000, 0, 1, hour, minute), {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    });

  // Which days.
  const anyDate = days.length === 31;
  const anyWeekday = weekdays.length === 7;
  // Monday first, Sunday last.
  const week = weekdays.map((day) => day || 7).sort((a, b) => a - b);
  const onWeekdays =
    week.join() === "1,2,3,4,5"
      ? words.onWeekdays
      : week.join() === "6,7"
        ? words.onWeekends
        : words.weekdays(list(week.map((day) => words.weekdayNames[day % 7]!)));
  const every = days.length > 5 && days[0] === 1 ? days[1]! - 1 : 0;
  const stepped =
    every > 1 &&
    days.length === Math.floor(30 / every) + 1 &&
    days.every((day, i) => day === 1 + i * every);
  const onDates = words.dates(
    stepped
      ? `${days.slice(0, 3).join(", ")}…`
      : list(fold(days, (day) => String(day))),
    days.length === 1,
  );
  let which = words.everyDay;
  if (cron.either) {
    if (!anyDate && !anyWeekday)
      which = words.eitherDay(onDates, onWeekdays);
  } else if (!anyDate && !anyWeekday) {
    which = words.bothDays(onWeekdays, onDates);
  } else if (!anyWeekday) which = onWeekdays;
  else if (!anyDate) which = onDates;

  const inMonths =
    months.length === 12
      ? ""
      : words.months(list(months.map((m) => words.monthNames[m - 1]!)));

  // What time of day. A few exact times read best after the days.
  const allDay = hours.length === 24;
  if (!allDay && minutes.length * hours.length <= 4) {
    const times = hours.flatMap((h) => minutes.map((m) => time(h, m)));
    const text = `${which} ${words.at(list(times))}`;
    return sentence(inMonths ? `${text}, ${inMonths}` : text);
  }

  const inARow = !allDay && hours.at(-1)! - hours[0]! === hours.length - 1;
  const span = inARow
    ? words.between(
        time(hours[0]!, minutes[0]!),
        time(hours.at(-1)!, minutes.at(-1)!),
      )
    : words.inHours(list(fold(hours, two)));
  let often: string;
  if (minutes.length === 1) {
    const minute = `:${two(minutes[0]!)}`;
    const by = step(hours, 24);
    if (allDay || by > 1) often = words.hourlyAt(by, minute);
    else if (!inARow && hours.length <= 6)
      often = words.at(list(hours.map((h) => time(h, minutes[0]!))));
    else often = `${words.hourlyAt(1, minute)} ${span}`;
  } else {
    const by = step(minutes, 60);
    often = by
      ? words.everyMinutes(by)
      : words.atMinutes(list(fold(minutes, String)));
    if (!allDay) often += ` ${span}`;
  }
  return sentence(
    [often, which === words.everyDay ? "" : which, inMonths]
      .filter(Boolean)
      .join(", "),
  );
}
