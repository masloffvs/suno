import { useState } from "react";
import {
  Button,
  DateRangePicker,
  resolveDateRange,
  useLocale,
  type DateRange,
} from "../src";

const strings = {
  ru: {
    title: "Журнал запросов",
    period: "Период",
    value: "Значение",
    from: "С",
    to: "По",
    again: "Прочитать заново",
    note: "Быстрый период остаётся относительным: даты считаются при каждом чтении.",
  },
  en: {
    title: "Request log",
    period: "Period",
    value: "Value",
    from: "From",
    to: "To",
    again: "Read again",
    note: "A quick range stays relative: the dates are counted every time it is read.",
  },
};

const exact: Intl.DateTimeFormatOptions = {
  dateStyle: "medium",
  timeStyle: "medium",
};

export function DateRangePickerDemo() {
  const { code, date } = useLocale();
  const t = code.startsWith("ru") ? strings.ru : strings.en;
  const [value, setValue] = useState<DateRange>({ last: 15, unit: "minute" });
  const [now, setNow] = useState(Date.now);
  const range = resolveDateRange(value, now);
  const rows = [
    [t.value, <code className="font-mono">{JSON.stringify(value)}</code>],
    [t.from, date(range.from, exact)],
    [t.to, date(range.to, exact)],
  ] as const;

  return (
    <div className="card-surface mx-auto w-full max-w-3xl space-y-3 bg-panel p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t.title}</h2>
        <DateRangePicker
          label={t.period}
          value={value}
          onChange={(next) => {
            setValue(next);
            setNow(Date.now());
          }}
        />
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-[14px] bg-paper p-3">
        {rows.map(([name, content]) => (
          <div key={name} className="contents">
            <dt className="text-muted">{name}</dt>
            <dd className="break-words tabular-nums">{content}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-48 flex-1 text-muted">{t.note}</p>
        <Button tone="secondary" onClick={() => setNow(Date.now())}>
          {t.again}
        </Button>
      </div>
    </div>
  );
}
