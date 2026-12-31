import { useId, type ReactNode } from "react";
import { useLocale } from "../i18n";
import { ActionBar, type PageAction } from "./ActionBar";
import { SearchField } from "./SearchField";

/**
 * A list together with everything that acts on it: the title, search and
 * actions above, the list itself, and its settings below. What belongs to one
 * row stays in the row; what is global to the app stays in its header.
 */
export function ListPanel({
  title,
  hideTitle = false,
  count,
  search,
  actions = [],
  footer,
  fluid = false,
  children,
}: {
  title: string;
  /** When the page or the tab above already says it. */
  hideTitle?: boolean;
  count?: number;
  search?: { value: string; onChange: (value: string) => void; label: string };
  actions?: readonly PageAction[];
  /** A setting of the whole list, such as a switch. */
  footer?: ReactNode;
  /** Takes all the width. Otherwise columns are kept from drifting apart. */
  fluid?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const { number } = useLocale();
  return (
    <section
      aria-labelledby={id}
      className={`@container card-surface w-full overflow-hidden bg-panel ${fluid ? "" : "mx-auto max-w-5xl"}`}
    >
      <header className="flex flex-wrap items-center gap-2 p-3">
        <h2
          id={id}
          className={
            hideTitle ? "sr-only" : "mr-1 px-1 text-[13px] font-semibold"
          }
        >
          {title}
          {count !== undefined && (
            <span className="ml-1.5 font-normal text-muted tabular-nums">
              {number(count)}
            </span>
          )}
        </h2>
        {search && (
          // A line of its own when narrow.
          <div className="order-last w-full @md:order-none @md:w-56">
            <SearchField {...search} />
          </div>
        )}
        {actions.length > 0 && (
          <div className="ml-auto">
            <ActionBar actions={actions} />
          </div>
        )}
      </header>
      {children}
      {footer && (
        <footer className="border-t border-line px-4 py-2.5 text-xs">
          {footer}
        </footer>
      )}
    </section>
  );
}
