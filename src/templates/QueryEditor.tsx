import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, Play } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { Alert } from "../molecules/Alert";
import {
  formatDuration,
  type QueryHistoryEntry,
  type QueryResult,
} from "../molecules/query";
import { QueryHistory } from "../molecules/QueryHistory";
import { QueryResultTable } from "../molecules/QueryResultTable";

type Outcome =
  { run: number } & (
    { result: QueryResult; durationMs: number } | { error: string }
  );

/**
 * A query field, what running it returned, and the queries run before.
 * The text and the history are yours; `onRun` asks your backend.
 */
export function QueryEditor({
  value,
  onChange,
  onRun,
  history,
  onHistoryChange,
  historyLimit = 30,
  label,
  placeholder,
}: {
  value: string;
  onChange: (query: string) => void;
  /** Rejects with the reason the query failed; its message is shown. */
  onRun: (query: string) => Promise<QueryResult>;
  /** Newest first. `[]` is a valid start. */
  history: readonly QueryHistoryEntry[];
  onHistoryChange: (history: QueryHistoryEntry[]) => void;
  historyLimit?: number;
  /** Accessible name of the query field. */
  label?: string;
  placeholder?: string;
}) {
  const { system, number } = useLocale();
  const text = system.query;
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // A query may finish after the history was changed, say cleared.
  const latest = useRef({ history, onHistoryChange });
  useEffect(() => {
    latest.current = { history, onHistoryChange };
  });
  const keys = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? "")
    ? "⌘+Enter"
    : "Ctrl+Enter";
  const blocked = running || !value.trim();

  async function run() {
    const query = value.trim();
    // The ref also stops a second shortcut before the next render.
    if (!query || busy.current) return;
    busy.current = true;
    setRunning(true);
    const at = Date.now();
    const start = performance.now();
    let entry: QueryHistoryEntry;
    try {
      const result = await onRun(query);
      const durationMs = result.durationMs ?? performance.now() - start;
      setOutcome({ run: at, result, durationMs });
      entry = { query, at, durationMs, rows: result.rows.length };
    } catch (reason) {
      setOutcome({
        run: at,
        error: reason instanceof Error ? reason.message : String(reason),
      });
      const durationMs = performance.now() - start;
      entry = { query, at, durationMs, failed: true };
    }
    busy.current = false;
    setRunning(false);
    const { history, onHistoryChange } = latest.current;
    onHistoryChange(
      [entry, ...history.filter((old) => old.query !== query)].slice(
        0,
        historyLimit,
      ),
    );
  }

  const done = outcome && "result" in outcome ? outcome : null;
  const failure =
    !running && outcome && "error" in outcome ? outcome.error : null;
  const table = done && done.result.columns.length > 0;
  const status = running
    ? text.running
    : done
      ? [
          table &&
            text.rows(done.result.rows.length, number(done.result.rows.length)),
          formatDuration(done.durationMs, number),
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

  return (
    <div className="@container mx-auto w-full max-w-6xl">
      <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-start">
        <div className="min-w-0 space-y-3 @3xl:flex-1">
          <form
            className="card-surface space-y-2 bg-panel p-3"
            onSubmit={(event) => {
              event.preventDefault();
              run();
            }}
          >
            <textarea
              ref={field}
              value={value}
              aria-label={label ?? text.label}
              aria-describedby={`${id}-keys`}
              placeholder={placeholder ?? text.placeholder}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              rows={5}
              className="block field-sizing-content max-h-[50dvh] min-h-28 w-full resize-y rounded-[14px] bg-paper px-3 py-2.5 font-mono text-xs/5 text-ink placeholder:text-muted"
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing)
                  return;
                if (!event.ctrlKey && !event.metaKey) return;
                event.preventDefault();
                run();
              }}
            />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <p
                id={`${id}-keys`}
                className="mr-auto px-1 text-[11px] text-muted"
              >
                {text.shortcut(keys)}
              </p>
              <Button
                type="submit"
                // Not `disabled`: that would drop the focus while running.
                aria-disabled={blocked}
                aria-keyshortcuts="Control+Enter Meta+Enter"
                className="aria-disabled:cursor-default aria-disabled:opacity-40"
              >
                {running ? (
                  <LoaderCircle
                    size={13}
                    aria-hidden="true"
                    className="motion-safe:animate-spin"
                  />
                ) : (
                  <Play size={13} aria-hidden="true" />
                )}
                {running ? text.running : text.run}
              </Button>
            </div>
          </form>

          <section
            aria-labelledby={`${id}-result`}
            aria-busy={running}
            className="card-surface overflow-hidden bg-panel pb-1"
          >
            <header className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 px-4">
              <h2 id={`${id}-result`} className="text-[13px] font-semibold">
                {text.result}
              </h2>
              <p role="status" className="text-xs text-muted tabular-nums">
                {status}
              </p>
            </header>
            {failure !== null ? (
              <div className="px-3 pb-2">
                <Alert tone="danger" title={text.failed}>
                  <pre className="font-mono whitespace-pre-wrap">{failure}</pre>
                </Alert>
              </div>
            ) : table ? (
              // The last result stays, dimmed, until the next one arrives.
              <div className={running ? "opacity-50" : ""}>
                <QueryResultTable
                  key={done.run}
                  result={done.result}
                  label={text.result}
                />
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-xs text-muted">
                {running ? (
                  <LoaderCircle
                    size={16}
                    aria-hidden="true"
                    className="mx-auto motion-safe:animate-spin"
                  />
                ) : done ? (
                  text.noTable
                ) : (
                  text.idle
                )}
              </p>
            )}
          </section>
        </div>

        <div className="min-w-0 @3xl:w-64 @3xl:shrink-0">
          <QueryHistory
            items={history}
            onSelect={(query) => {
              onChange(query);
              field.current?.focus();
            }}
            onClear={() => onHistoryChange([])}
          />
        </div>
      </div>
    </div>
  );
}
