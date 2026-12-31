import { useMemo, useState } from "react";
import { useLocale } from "../i18n";

export type Facet<T> = {
  id: string;
  title: string;
  /** What an item counts as here; several if it belongs to several. */
  values: (item: T) => string | readonly string[];
};

export type FacetGroup = {
  id: string;
  title: string;
  options: { value: string; count: number; checked: boolean }[];
};

const list = (value: string | readonly string[]) =>
  typeof value === "string" ? [value] : value;

/**
 * Search and filters of a catalog. Values of one facet widen the result, and
 * different facets narrow it. A count says how many items the option would
 * give with everything else as it is.
 *
 * Keep `facets` and `text` outside of render or memoized.
 */
export function useCatalog<T>(
  items: readonly T[],
  facets: readonly Facet<T>[],
  /** What the search looks in. */
  text: (item: T) => string,
) {
  const { code } = useLocale();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({});

  const { results, groups } = useMemo(() => {
    const words = query.toLocaleLowerCase(code).split(/\s+/).filter(Boolean);
    const found = items.filter((item) => {
      const where = text(item).toLocaleLowerCase(code);
      return words.every((word) => where.includes(word));
    });
    /** Passes every facet except the one named. */
    const passes = (item: T, except?: string) =>
      facets.every((facet) => {
        const wanted = selected[facet.id];
        return (
          facet.id === except ||
          !wanted?.length ||
          list(facet.values(item)).some((value) => wanted.includes(value))
        );
      });
    const groups: FacetGroup[] = facets.map((facet) => {
      // Ordered by the whole catalog, so options do not jump while filtering.
      const totals = new Map<string, number>();
      for (const item of items)
        for (const value of list(facet.values(item)))
          totals.set(value, (totals.get(value) ?? 0) + 1);
      const others = found.filter((item) => passes(item, facet.id));
      return {
        id: facet.id,
        title: facet.title,
        options: [...totals]
          .sort(([a, m], [b, n]) => n - m || a.localeCompare(b, code))
          .map(([value]) => ({
            value,
            count: others.filter((item) =>
              list(facet.values(item)).includes(value),
            ).length,
            checked: selected[facet.id]?.includes(value) ?? false,
          })),
      };
    });
    return { results: found.filter((item) => passes(item)), groups };
  }, [items, facets, text, query, selected, code]);

  function toggle(facet: string, value: string) {
    setSelected((old) => {
      const values = old[facet] ?? [];
      return {
        ...old,
        [facet]: values.includes(value)
          ? values.filter((v) => v !== value)
          : [...values, value],
      };
    });
  }
  /** Leaves one value checked and nothing else: a "view all" link. */
  function only(facet: string, value: string) {
    setQuery("");
    setSelected({ [facet]: [value] });
  }
  function reset() {
    setQuery("");
    setSelected({});
  }
  const active =
    query.trim() !== "" ||
    Object.values(selected).some((values) => values.length > 0);
  return { query, setQuery, results, groups, toggle, only, reset, active };
}
