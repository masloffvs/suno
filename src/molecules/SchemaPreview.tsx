import { useState } from "react";
import { Segments } from "../atoms/Segments";
import { useLocale } from "../i18n";
import type { ColumnType, SchemaColumn } from "./schema";

/** Made-up records of the table, as rows and as JSON. */
export function SchemaPreview({
  columns,
  types,
}: {
  columns: readonly SchemaColumn[];
  types: readonly ColumnType[];
}) {
  const { system } = useLocale();
  const text = system.schema;
  const [json, setJson] = useState(false);

  function value(column: SchemaColumn, row: number): unknown {
    // The last row leaves out all it may.
    if (row === 2 && !column.required) return null;
    switch (column.type) {
      case "number":
        return [42, 7, 1250][row];
      case "boolean":
        return row !== 1;
      case "date":
        return `2026-01-${12 + row}`;
      case "datetime":
        return `2026-01-${12 + row}T0${9 - row}:30:00Z`;
      case "json":
        return { id: row + 1 };
      default:
        return text.sampleText(row + 1);
    }
  }
  const shown = (v: unknown) =>
    v === null
      ? "—"
      : typeof v === "boolean"
        ? v
          ? text.yes
          : text.no
        : typeof v === "object"
          ? JSON.stringify(v)
          : String(v);
  const names = columns.map(
    (column, i) => column.name.trim() || text.unnamed(i + 1),
  );

  return (
    <section className="card-surface space-y-2 bg-panel p-4 text-xs">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{text.preview}</h3>
        <Segments
          label={text.preview}
          values={[text.table, "JSON"]}
          value={json ? "JSON" : text.table}
          onChange={(next) => setJson(next === "JSON")}
        />
      </header>
      {json ? (
        <pre className="overflow-x-auto rounded-xl bg-paper p-3 font-mono text-[11px]">
          {JSON.stringify(
            Object.fromEntries(
              columns.map((column, i) => [names[i], value(column, 0)]),
            ),
            null,
            2,
          )}
        </pre>
      ) : (
        <div tabIndex={0} className="overflow-x-auto rounded-xl bg-paper">
          <table className="w-full text-left whitespace-nowrap">
            <thead>
              <tr>
                {columns.map((column, i) => (
                  <th key={column.id} className="px-3 py-2 font-medium">
                    {names[i]}
                    {column.required && <span aria-hidden="true"> *</span>}
                    <span className="block text-[11px] font-normal text-muted">
                      {types.find((t) => t.value === column.type)?.label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2].map((row) => (
                <tr key={row} className="even:bg-panel/60">
                  {columns.map((column) => (
                    <td key={column.id} className="px-3 py-1.5 text-muted">
                      {shown(value(column, row))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
