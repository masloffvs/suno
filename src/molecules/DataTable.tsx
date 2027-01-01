import type { ReactNode } from "react";
import { useSort, type Sort, type Sortable } from "../hooks/use-sort";
import { SortHeader } from "./SortHeader";
import { VirtualTable } from "./VirtualTable";

export type Column<T> = Sortable<T> & {
  title: string;
  cell: (item: T) => ReactNode;
  /** In pixels. Columns without it share the space that is left. */
  width?: number;
  /** Where not all columns fit, those with less of it are left out first. */
  priority?: number;
  /** "end" suits numbers. */
  align?: "start" | "end";
};
type TableProps<T> = Omit<
  Parameters<typeof VirtualTable<T>>[0],
  "header" | "row" | "columns"
>;

/**
 * A table described by its columns; those with `sortBy` sort on click.
 * It sorts `items` by itself. If they are only a page of a longer list, sort
 * the list with useSort and pass `sort` and `onSort`.
 */
export function DataTable<T>({
  items,
  columns,
  defaultSort = null,
  sort,
  onSort,
  ...props
}: TableProps<T> & {
  /** Keep it outside of render or memoized: a new array sorts again. */
  columns: readonly Column<T>[];
  defaultSort?: Sort | null;
  /** The order `items` are already in; null when there is none. */
  sort?: Sort | null;
  onSort?: (id: string) => void;
}) {
  const controlled = sort !== undefined;
  const own = useSort(items, columns, controlled ? null : defaultSort);
  const current = controlled ? sort : own.sort;
  const side = (column: Column<T>) =>
    column.align === "end" ? "text-right" : "";
  return (
    <VirtualTable<T>
      {...props}
      items={controlled ? items : own.sorted}
      columns={columns.length}
      header={
        <tr className="bg-paper text-muted">
          {columns.map((column) =>
            column.sortBy ? (
              <SortHeader
                key={column.id}
                label={column.title}
                className={side(column)}
                width={column.width}
                direction={
                  current?.id === column.id ? current.direction : undefined
                }
                onSort={() =>
                  controlled ? onSort?.(column.id) : own.toggle(column.id)
                }
              />
            ) : (
              <th
                key={column.id}
                scope="col"
                className={`py-1 ${side(column)}`}
                style={{ width: column.width }}
              >
                {column.title}
              </th>
            ),
          )}
        </tr>
      }
      row={(item) =>
        columns.map((column) => (
          <td key={column.id} className={side(column)}>
            {column.cell(item)}
          </td>
        ))
      }
    />
  );
}
