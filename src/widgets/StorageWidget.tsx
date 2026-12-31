import { Database } from "lucide-react";
import { useLocale } from "../i18n";
import { Meters } from "../molecules/Meters";
import { PagedTable, type PagedTableProps } from "../molecules/PagedTable";
import { Section } from "../molecules/Section";
import { ShareBar } from "../molecules/ShareBar";
import { Stats } from "../molecules/Stats";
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

/** How full the disks are and what takes up the space. */
export function StorageReport<T>({
  disks,
  parts,
  highlight,
  table,
}: StorageReportProps<T>) {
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

  return (
    <div className="space-y-4">
      <Stats
        items={[
          {
            label: text.used,
            value: size(used),
            note: text.ofTotal(size(total)),
          },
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
        ]}
      />
      {parts && (
        <Section title={text.parts}>
          <ShareBar
            total={total}
            items={[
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
            ]}
            empty={{ label: text.free, text: describe(free) }}
          />
        </Section>
      )}
      <Section title={text.disks}>
        <Meters
          items={disks.map((disk) => {
            const full = disk.total > 0 ? disk.used / disk.total : 0;
            return {
              label: disk.name,
              value: disk.used,
              max: disk.total,
              // What is left matters more than what is taken.
              text: text.freeOf(
                size(Math.max(0, disk.total - disk.used)),
                size(disk.total),
              ),
              tone:
                full >= 0.9 ? "danger" : full >= 0.75 ? "warning" : undefined,
            };
          })}
        />
      </Section>
      {table && <PagedTable<T> {...table} />}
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
    minSize: { w: 4, h: 4 },
    ...widget,
    content: (
      <StorageReport<T>
        disks={disks}
        parts={parts}
        highlight={highlight}
        table={table}
      />
    ),
  };
}
