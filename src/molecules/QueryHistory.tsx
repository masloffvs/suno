import { useId } from "react";
import { CircleAlert, Trash2 } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";
import { formatDuration, type QueryHistoryEntry } from "./query";

/** Queries run before, newest first. Choosing one hands it back. */
export function QueryHistory({
  items,
  onSelect,
  onClear,
}: {
  items: readonly QueryHistoryEntry[];
  onSelect: (query: string) => void;
  /** Adds the button that empties the list. */
  onClear?: () => void;
}) {
  const id = useId();
  const { system, number, date } = useLocale();
  const text = system.query;
  return (
    <section
      aria-labelledby={id}
      className="card-surface min-w-0 overflow-hidden bg-panel pb-2"
    >
      <header className="flex h-10 items-center justify-between gap-2 pr-3 pl-4">
        <h2 id={id} className="text-[13px] font-semibold">
          {text.history}
        </h2>
        {onClear && items.length > 0 && (
          <IconButton label={text.clearHistory} onClick={onClear}>
            <Trash2 size={13} />
          </IconButton>
        )}
      </header>
      {items.length ? (
        <ul className="max-h-[60dvh] space-y-1 overflow-y-auto px-2 py-1">
          {items.map((item) => (
            <li key={`${item.at} ${item.query}`}>
              <button
                type="button"
                title={text.restore}
                className="block w-full rounded-[14px] px-2 py-1.5 text-left text-xs hover:bg-paper"
                onClick={() => onSelect(item.query)}
              >
                <span className="line-clamp-2 font-mono whitespace-pre-wrap wrap-anywhere">
                  {item.query}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted tabular-nums">
                  <span>
                    {date(item.at, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {item.failed ? (
                    <span className="inline-flex items-center gap-1 text-danger">
                      <CircleAlert size={11} aria-hidden="true" />
                      {text.error}
                    </span>
                  ) : (
                    item.rows !== undefined && (
                      <span>{text.rows(item.rows, number(item.rows))}</span>
                    )
                  )}
                  <span>{formatDuration(item.durationMs, number)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 pb-2 text-xs text-muted">{text.historyEmpty}</p>
      )}
    </section>
  );
}
