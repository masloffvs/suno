import type { Key } from "react";
import { usePagination } from "../hooks/use-pagination";
import { useSort, type Sort } from "../hooks/use-sort";
import { DataTable, type Column } from "./DataTable";
import type { Fit } from "./fit";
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
  /**
   * The room there is: a page is as long as fits, and columns that do not fit
   * are left out, those of the lowest `priority` first.
   */
  fit?: Fit;
};

const HEAD = 24,
  ROW = 24,
  PAGES = 36;

/** The height of a fitted table with that many rows and no pages. */
export const tableHeight = (rows: number) => HEAD + rows * ROW;
/** The least a fitted table with pages is worth showing in: three rows. */
export const MIN_TABLE_HEIGHT = tableHeight(3) + PAGES;

function fitColumns<T>(columns: readonly Column<T>[], width: number) {
  const shown = [...columns];
  const need = () =>
    shown.reduce((sum, column) => sum + (column.width ?? 110), 0);
  while (shown.length > 2 && need() > width) {
    const least = Math.min(...shown.map((column) => column.priority ?? 0));
    shown.splice(
      shown.findIndex((column) => (column.priority ?? 0) === least),
      1,
    );
  }
  return { shown, width: Math.min(need(), width) };
}

/** A sortable table with its pages, when there is more than one. */
export function PagedTable<T>({
  items,
  columns,
  defaultSort,
  pageSize = 10,
  // A narrow widget scrolls the table sideways.
  minWidth = columns.reduce((sum, column) => sum + (column.width ?? 130), 0),
  fit,
  ...props
}: PagedTableProps<T>) {
  // Sorted before it is cut into pages.
  const { sorted, sort, toggle } = useSort(items, columns, defaultSort);
  const size = !fit
    ? pageSize
    : tableHeight(items.length) <= fit.height
      ? Math.max(1, items.length)
      : Math.max(1, Math.floor((fit.height - HEAD - PAGES) / ROW));
  const pages = usePagination(sorted, size);
  // The room has changed; the first row on screen stays on it.
  if (fit && pages.pageSize !== size) pages.setPageSize(size);
  const fitted = fit && fitColumns(columns, fit.width);
  return (
    <div>
      <DataTable<T>
        {...props}
        minWidth={fitted ? fitted.width : minWidth}
        maxHeight={fit ? fit.height + "px" : undefined}
        // Rows of one line, so that their number says their height.
        className={fit ? "[&_td]:truncate [&_th]:truncate" : ""}
        items={pages.pageItems}
        columns={fitted ? fitted.shown : columns}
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
          compact={fit && fit.width < 360}
        />
      )}
    </div>
  );
}
