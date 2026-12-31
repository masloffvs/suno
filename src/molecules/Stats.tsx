import type { ReactNode } from "react";

export type Stat = {
  label: string;
  value: ReactNode;
  /** A small extra after the value, such as a share. */
  note?: ReactNode;
};

/** Key figures in a row that wraps when there is no room. */
export function Stats({ items }: { items: readonly Stat[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,120px),1fr))] gap-3 px-1">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="truncate text-xs text-muted">{item.label}</dt>
          <dd className="flex flex-wrap items-baseline gap-x-1.5 text-xl font-medium tracking-tight whitespace-nowrap tabular-nums">
            {item.value}
            {item.note != null && (
              <span className="text-xs font-normal tracking-normal text-muted">
                {item.note}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
