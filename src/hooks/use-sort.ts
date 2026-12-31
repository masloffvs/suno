import { useMemo, useState } from "react";
import { useLocale } from "../i18n";

export type Sort = { id: string; direction: "ascending" | "descending" };
export type SortValue = string | number | boolean | Date | null | undefined;
export type Sortable<T> = {
  id: string;
  /** What the column is ordered by. Leave out if it cannot be sorted. */
  sortBy?: (item: T) => SortValue;
};

/** Missing values become null: they go last whatever the direction. */
function comparable(value: SortValue) {
  if (value == null || value === "") return null;
  if (typeof value === "string") return value;
  const number = Number(value);
  return Number.isNaN(number) ? null : number;
}

function sortItems<T>(
  items: readonly T[],
  sortBy: (item: T) => SortValue,
  direction: Sort["direction"],
  code: string,
) {
  // "Item 10" goes after "Item 9", and letters follow the language.
  const { compare } = new Intl.Collator(code, { numeric: true });
  const sign = direction === "ascending" ? 1 : -1;
  return items
    .map((item) => ({ item, key: comparable(sortBy(item)) }))
    .sort(({ key: a }, { key: b }) => {
      if (a === null || b === null)
        return Number(a === null) - Number(b === null);
      if (typeof a === "number" && typeof b === "number") return sign * (a - b);
      return sign * compare(String(a), String(b));
    })
    .map(({ item }) => item);
}

/**
 * Sorting for a table. Keep `columns` outside of render or memoized: a new
 * array sorts the items again.
 */
export function useSort<T>(
  items: readonly T[],
  columns: readonly Sortable<T>[],
  initial: Sort | null = null,
) {
  const { code } = useLocale();
  const [sort, setSort] = useState(initial);
  const sorted = useMemo(() => {
    const sortBy = columns.find((column) => column.id === sort?.id)?.sortBy;
    return sort && sortBy
      ? sortItems(items, sortBy, sort.direction, code)
      : items;
  }, [items, columns, sort, code]);
  /** Ascending, descending, then back to the original order. */
  function toggle(id: string) {
    setSort((old) => {
      if (old?.id !== id) return { id, direction: "ascending" };
      return old.direction === "ascending"
        ? { id, direction: "descending" }
        : null;
    });
  }
  return { sorted, sort, setSort, toggle };
}
