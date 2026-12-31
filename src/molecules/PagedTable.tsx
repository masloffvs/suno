import type { Key } from "react";
import { usePagination } from "../hooks/use-pagination";
import { useSort, type Sort } from "../hooks/use-sort";
import { DataTable, type Column } from "./DataTable";
import { Pagination } from "./Pagination";

export type PagedTableProps<T> = {
  /** Accessible name of the table. */
  label: string;
  items: readonly T[];
  itemKey: (item: T) => Key;
  /** Keep it outside of render or memoized. */
  columns: readonly Column<T>[];
  defaultSort?: Sort;
  pageSize?: number;
  /** By default enough for no column to be squeezed onto its neighbour. */
  minWidth?: number;
};

/** A sortable table with its pages, when there is more than one. */
export function PagedTable<T>({
  items,
  columns,
  defaultSort,
  pageSize = 10,
  // A narrow widget scrolls the table sideways.
  minWidth = columns.reduce((sum, column) => sum + (column.width ?? 130), 0),
  ...props
}: PagedTableProps<T>) {
  // Sorted before it is cut into pages.
  const { sorted, sort, toggle } = useSort(items, columns, defaultSort);
  const pages = usePagination(sorted, pageSize);
  return (
    <div>
      <DataTable<T>
        {...props}
        minWidth={minWidth}
        items={pages.pageItems}
        columns={columns}
        sort={sort}
        onSort={(id) => {
          toggle(id);
          pages.setPage(1);
        }}
      />
      {pages.pageCount > 1 && (
        <Pagination
          page={pages.page}
          pageSize={pages.pageSize}
          total={pages.total}
          onPageChange={pages.setPage}
        />
      )}
    </div>
  );
}
