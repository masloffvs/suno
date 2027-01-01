import type { Key, ReactNode } from "react";
import { useLocale } from "../i18n";
import { fitRows } from "./fit";

/**
 * A list that shows as many items as fit into `height` and says how many are
 * left, such as a ranking in a widget. Put the most important ones first.
 */
export function FitList<T>({
  items,
  itemKey,
  children,
  height,
  rowHeight = 22,
}: {
  items: readonly T[];
  itemKey: (item: T) => Key;
  /** One line of text: it must not be taller than `rowHeight`. */
  children: (item: T) => ReactNode;
  height: number;
  rowHeight?: number;
}) {
  const { system, number } = useLocale();
  const count = fitRows(items.length, height, rowHeight);
  return (
    <div className="text-xs">
      <ol>
        {items.slice(0, count).map((item) => (
          <li
            key={itemKey(item)}
            className="flex items-center overflow-hidden whitespace-nowrap"
            style={{ height: rowHeight }}
          >
            {children(item)}
          </li>
        ))}
      </ol>
      {count < items.length && (
        <p className="h-5 leading-5 text-muted">
          {system.widgets.more(number(items.length - count))}
        </p>
      )}
    </div>
  );
}
