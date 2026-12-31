import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "../i18n";
import { DataTable, type Column } from "./DataTable";
import type { QueryResult } from "./query";

type Row = { id: number; values: readonly unknown[] };

/** How far the table dissolves at a side that has more behind it. */
const FADE = 48;

const asText = (value: unknown) =>
  typeof value === "object" ? JSON.stringify(value) : String(value);

function describe({ columns, rows }: QueryResult) {
  // Enough rows to guess a width from, however long the result is.
  const sample = rows.slice(0, 200);
  return columns.map((name, at): Column<Row> => {
    let longest = name.length;
    let numbers = 0;
    let others = 0;
    for (const row of sample) {
      const value = row[at];
      if (value == null) continue;
      longest = Math.max(longest, asText(value).length);
      if (typeof value === "number" || typeof value === "bigint") numbers++;
      else others++;
    }
    return {
      // Two columns of a join may share a name.
      id: String(at),
      title: name,
      width: Math.min(320, Math.max(80, Math.round(longest * 7.5) + 40)),
      align: numbers && !others ? "end" : "start",
      sortBy: ({ values }) => {
        const value = values[at];
        if (value == null) return null;
        return typeof value === "number" || typeof value === "boolean"
          ? value
          : asText(value);
      },
      cell: ({ values }) => {
        const value = values[at];
        if (value == null)
          return <span className="font-mono text-muted italic">NULL</span>;
        const text = asText(value);
        return (
          <span className="block truncate font-mono" title={text}>
            {text}
          </span>
        );
      },
    };
  });
}

/**
 * Rows as a database returned them, sortable by any column. Give it a new
 * `key` for a new result.
 */
export function QueryResultTable({
  result,
  label,
}: {
  result: QueryResult;
  /** Accessible name of the table. */
  label: string;
}) {
  const { system } = useLocale();
  const columns = useMemo(() => describe(result), [result]);
  const rows = useMemo(
    () => result.rows.map((values, id) => ({ id, values })),
    [result],
  );
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ back: 0, forward: 0, gutter: 0 });
  function measure() {
    const view = box.current!.firstElementChild as HTMLElement;
    const { scrollLeft, scrollWidth, clientWidth, offsetWidth } = view;
    const back = scrollLeft > 1 ? FADE : 0;
    const forward = scrollLeft + clientWidth < scrollWidth - 1 ? FADE : 0;
    // The vertical scrollbar, which must not fade with the columns.
    const gutter = offsetWidth - clientWidth;
    setEdge((old) =>
      old.back === back && old.forward === forward && old.gutter === gutter
        ? old
        : { back, forward, gutter },
    );
  }
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(box.current!.firstElementChild!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      // A mask, so that it works over any background.
      style={{
        maskImage: `linear-gradient(to right, transparent, black ${edge.back}px, black calc(100% - ${edge.gutter + edge.forward}px), transparent calc(100% - ${edge.gutter}px), black 0)`,
      }}
    >
      <DataTable<Row>
        label={label}
        items={rows}
        itemKey={(row) => row.id}
        columns={columns}
        minWidth={columns.reduce((sum, column) => sum + column.width!, 0)}
        empty={system.query.noRows}
        onScroll={measure}
      />
    </div>
  );
}
