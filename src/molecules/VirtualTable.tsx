import {
  useEffect,
  useState,
  type HTMLAttributes,
  type Key,
  type ReactNode,
} from "react";
import { TableVirtuoso, type TableComponents } from "react-virtuoso";
import { useLocale } from "../i18n";

type Context<T> = {
  label: string;
  columns: number;
  empty: ReactNode;
  rowProps?: (item: T) => HTMLAttributes<HTMLTableRowElement>;
  rowBusy?: (item: T) => boolean;
};

// Defined once: a new component type on every render would remount the rows.
const parts: TableComponents<unknown, Context<unknown>> = {
  Table: ({ context, style, ...props }) => (
    <table
      {...props}
      aria-label={context.label}
      style={style}
      className="w-full min-w-(--table-min) table-fixed border-separate border-spacing-0 text-left text-xs tabular-nums [&_td]:px-3 [&_td]:py-1 [&_th]:px-3 [&_th]:font-medium"
    />
  ),
  TableRow: ({ item, context, ...props }) => {
    const busy = context.rowBusy?.(item) || undefined;
    return (
      <tr
        {...props}
        {...context.rowProps?.(item)}
        data-busy={busy}
        aria-busy={busy}
      />
    );
  },
  EmptyPlaceholder: ({ context }) => (
    <tbody>
      <tr>
        <td colSpan={context.columns} className="h-14 text-center text-muted">
          {context.empty}
        </td>
      </tr>
    </tbody>
  ),
};

/**
 * A table that renders only the rows in view, so a hundred thousand rows
 * scroll like ten. It is as tall as its rows, up to `maxHeight`, and fades
 * them out at the edges that have more to scroll.
 * Column widths come from the header cells.
 */
export function VirtualTable<T>({
  label,
  items,
  itemKey,
  header,
  footer,
  row,
  rowProps,
  rowBusy,
  columns,
  empty,
  maxHeight = "60dvh",
  minWidth = 0,
  className = "",
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Accessible name of the table. */
  label: string;
  items: readonly T[];
  itemKey: (item: T) => Key;
  /** The `<tr>` of column headings. It stays in place while scrolling. */
  header: ReactNode;
  footer?: ReactNode;
  /** The `<td>` cells of one row. */
  row: (item: T) => ReactNode;
  rowProps?: (item: T) => HTMLAttributes<HTMLTableRowElement>;
  /** Marks a row as being worked on. */
  rowBusy?: (item: T) => boolean;
  columns: number;
  empty?: ReactNode;
  maxHeight?: string;
  minWidth?: number;
}) {
  // A first guess, replaced as soon as the rows are measured.
  const [height, setHeight] = useState(() => (items.length + 2) * 36);
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);
  const { system } = useLocale();
  // A sideways scrollbar takes its room from the rows, so it is added back.
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [bar, setBar] = useState(0);
  useEffect(() => {
    if (!scroller) return;
    const observer = new ResizeObserver(() =>
      setBar(scroller.offsetHeight - scroller.clientHeight),
    );
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scroller]);
  return (
    <TableVirtuoso<T, Context<T>>
      {...props}
      className={`suno-vtable ${className}`}
      data-at-top={atTop}
      data-at-bottom={atBottom}
      data-empty={items.length ? undefined : true}
      data-short={items.length === 1 || undefined}
      scrollerRef={(element) => setScroller(element as HTMLElement | null)}
      atTopStateChange={setAtTop}
      atBottomStateChange={setAtBottom}
      data={items as T[]}
      context={{
        label,
        columns,
        empty: empty ?? system.table.empty,
        rowProps,
        rowBusy,
      }}
      components={parts as unknown as TableComponents<T, Context<T>>}
      computeItemKey={(_, item) => itemKey(item)}
      itemContent={(_, item) => row(item)}
      fixedHeaderContent={() => header}
      // Without a footer an empty one still carries the bottom fade.
      fixedFooterContent={() =>
        footer ?? (
          <tr>
            <td colSpan={columns} className="!p-0" />
          </tr>
        )
      }
      totalListHeightChanged={setHeight}
      increaseViewportBy={200}
      style={{
        height: `min(${(items.length ? height : 100) + bar}px, ${maxHeight})`,
        ["--table-min" as string]: minWidth + "px",
      }}
    />
  );
}
