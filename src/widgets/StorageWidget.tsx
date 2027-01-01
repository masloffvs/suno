import { Database } from "lucide-react";
import { useLocale } from "../i18n";
import { clamp, fitRows, type Fit } from "../molecules/fit";
import { Meters, type Meter } from "../molecules/Meters";
import {
  MIN_TABLE_HEIGHT,
  PagedTable,
  type PagedTableProps,
} from "../molecules/PagedTable";
import { Section } from "../molecules/Section";
import { ShareBar, type Share } from "../molecules/ShareBar";
import { Stats, type Stat } from "../molecules/Stats";
import type { Widget } from "../templates/WidgetLayout";
import { formatBytes } from "./format-bytes";

/** All sizes are in bytes. */
export type Disk = { name: string; used: number; total: number };
export type StoragePart = { label: string; bytes: number };

export type StorageReportProps<T> = {
  disks: readonly Disk[];
  /**
   * What takes up the space. The rest of the used space and the free space are
   * added by themselves.
   */
  parts?: readonly StoragePart[];
  /** One more figure next to used and free, such as your own data. */
  highlight?: StoragePart;
  table?: PagedTableProps<T>;
};

const GAP = 16,
  STATS = 44,
  TITLE = 24,
  BAR = 12,
  LEGEND_LINE = 20,
  METER = 34;

const fullness = (disk: Disk) => (disk.total > 0 ? disk.used / disk.total : 0);

/** What is shown, and how much of it, in a place of that size. */
function plan(
  { width, height }: Fit,
  disks: number,
  legend: number,
  table: boolean,
) {
  // A wide widget has the table beside the figures.
  const wide = table && width >= 720;
  const column = wide ? (width - GAP) / 2 : width;
  let room = height - STATS;

  // The disks come first: a full one is what must not be missed.
  const meters = fitRows(
    disks,
    room - GAP - TITLE + 8,
    METER,
    LEGEND_LINE,
  );
  if (meters > 0)
    room -=
      GAP + TITLE + meters * METER - 8 + (meters < disks ? LEGEND_LINE : 0);

  // Then what takes up the space: the bar, and its legend as far as it goes.
  const bar = legend > 0 && room >= GAP + TITLE + BAR;
  let lines = 0;
  if (bar) {
    room -= GAP + TITLE + BAR;
    const across = Math.max(1, Math.floor((column + 20) / 240));
    const down = clamp(
      Math.floor((room - 8) / LEGEND_LINE),
      0,
      Math.ceil(legend / across),
    );
    lines = down * across;
    if (down) room -= 8 + down * LEGEND_LINE;
  }

  const rows = wide ? height : room - GAP;
  return {
    wide,
    column,
    // Stats have 4px of padding at each side and wrap under 120px each.
    stats: Math.max(1, Math.floor((column - 8 + 12) / 132)),
    meters: Math.max(0, meters),
    bar,
    lines,
    table:
      table && (wide || rows >= MIN_TABLE_HEIGHT)
        ? { width: wide ? width - GAP - column : width, height: rows }
        : undefined,
  };
}

/**
 * How full the disks are and what takes up the space.
 *
 * Given `fit`, it shows what fits in that place: a wide one has the table
 * beside the figures, a low one fewer lines, a small one only the free space.
 */
export function StorageReport<T>({
  disks,
  parts,
  highlight,
  table,
  fit,
}: StorageReportProps<T> & { fit?: Fit }) {
  const { system, number } = useLocale();
  const text = system.storage;
  const size = (bytes: number) => formatBytes(bytes, number);
  const used = disks.reduce((sum, disk) => sum + disk.used, 0);
  const total = disks.reduce((sum, disk) => sum + disk.total, 0);
  const free = Math.max(0, total - used);
  // Small shares keep a digit, so that they do not all read as nothing.
  const share = (bytes: number) => {
    const part = total > 0 ? bytes / total : 0;
    const print = (value: number) =>
      number(value, {
        style: "percent",
        maximumFractionDigits: value < 0.1 ? 1 : 0,
      });
    // Something small is still not nothing.
    return part > 0 && part < 0.001 ? "<" + print(0.001) : print(part);
  };
  // The largest first; what no part accounts for goes last.
  const named = [...(parts ?? [])].sort((a, b) => b.bytes - a.bytes);
  const rest = used - named.reduce((sum, part) => sum + part.bytes, 0);
  const describe = (bytes: number) => `${size(bytes)} · ${share(bytes)}`;

  const tone = (disk: Disk): Meter["tone"] => {
    const full = fullness(disk);
    return full >= 0.9 ? "danger" : full >= 0.75 ? "warning" : undefined;
  };
  const meter = (disk: Disk): Meter => ({
    label: disk.name,
    value: disk.used,
    max: disk.total,
    // What is left matters more than what is taken.
    text: text.freeOf(
      size(Math.max(0, disk.total - disk.used)),
      size(disk.total),
    ),
    tone: tone(disk),
  });
  const stats: Stat[] = [
    { label: text.used, value: size(used), note: text.ofTotal(size(total)) },
    { label: text.free, value: size(free), note: share(free) },
    ...(highlight
      ? [
          {
            label: highlight.label,
            value: size(highlight.bytes),
            note: share(highlight.bytes),
          },
        ]
      : []),
  ];
  const shares: Share[] = [
    ...named.map((part) => ({
      label: part.label,
      value: part.bytes,
      text: describe(part.bytes),
    })),
    ...(rest > 0
      ? [
          {
            label: text.other,
            value: rest,
            text: describe(rest),
            color: "var(--color-muted)",
          },
        ]
      : []),
  ];
  const bar = (legend?: number) => (
    <Section title={text.parts}>
      <ShareBar
        total={total}
        items={shares}
        empty={{ label: text.free, text: describe(free) }}
        legend={legend}
      />
    </Section>
  );

  if (!fit)
    return (
      <div className="space-y-4">
        <Stats items={stats} />
        {parts && bar()}
        <Section title={text.disks}>
          <Meters items={disks.map(meter)} />
        </Section>
        {table && <PagedTable<T> {...table} />}
      </div>
    );

  const fullest = [...disks].sort((a, b) => fullness(b) - fullness(a));

  if (fit.height < 190 || fit.width < 250) {
    const worst = fullest[0];
    return (
      <div className="flex h-full flex-col justify-center gap-2 overflow-hidden px-1">
        <div>
          <p className="truncate text-xs text-muted">{text.free}</p>
          <p className="truncate text-2xl leading-8 font-medium tabular-nums">
            {size(free)}
          </p>
        </div>
        <Meters
          items={[
            { label: text.used, value: used, max: total },
            // One disk running out, if there is room to name it.
            ...(worst && tone(worst) && fit.height >= 130
              ? [{ ...meter(worst), text: undefined }]
              : []),
          ]}
        />
      </div>
    );
  }

  const view = plan(fit, disks.length, parts ? shares.length + 1 : 0, !!table);
  // In their own order while all are there, the fullest ones when not.
  const listed =
    view.meters < disks.length ? fullest.slice(0, view.meters) : disks;
  const figures = (
    <div className="flex min-w-0 flex-col gap-4">
      <Stats items={stats.slice(0, view.stats)} />
      {view.bar && bar(view.lines)}
      {view.meters > 0 && (
        <Section title={text.disks}>
          <Meters items={listed.map(meter)} />
          {view.meters < disks.length && (
            <p className="text-xs leading-5 text-muted">
              {system.widgets.more(number(disks.length - view.meters))}
            </p>
          )}
        </Section>
      )}
    </div>
  );
  const details = table && view.table && (
    <div className="min-w-0">
      <PagedTable<T> {...table} fit={view.table} />
    </div>
  );
  return (
    <div
      className={
        view.wide
          ? "grid h-full gap-4 overflow-hidden"
          : "flex h-full flex-col gap-4 overflow-hidden"
      }
      style={
        view.wide
          ? { gridTemplateColumns: `${view.column}px minmax(0,1fr)` }
          : undefined
      }
    >
      {figures}
      {details}
    </div>
  );
}

/** StorageReport as a ready widget of WidgetLayout. */
export function storageWidget<T>({
  disks,
  parts,
  highlight,
  table,
  ...widget
}: StorageReportProps<T> & Omit<Widget, "content">): Widget {
  return {
    icon: <Database size={14} />,
    size: { w: 6, h: 8 },
    minSize: { w: 2, h: 2 },
    ...widget,
    content: (box) => (
      <StorageReport<T>
        disks={disks}
        parts={parts}
        highlight={highlight}
        table={table}
        fit={box}
      />
    ),
  };
}
