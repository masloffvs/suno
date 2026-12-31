import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
  type WheelEvent,
} from "react";
import { Virtuoso, type VirtuosoHandle } from "react-virtuoso";
import { ArrowDown, Check, ChevronRight, Copy } from "lucide-react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { logLevels, logRecord, type LogEntry, type LogLevel } from "./log";
import { SearchField } from "./SearchField";

const tones: Record<LogLevel, { text: string; dot: string; row: string }> = {
  trace: { text: "text-muted", dot: "bg-muted/50", row: "" },
  debug: { text: "text-muted", dot: "bg-muted", row: "" },
  info: { text: "text-info", dot: "bg-info", row: "" },
  warn: { text: "text-warning", dot: "bg-warning", row: "bg-warning/8" },
  error: { text: "text-danger", dot: "bg-danger", row: "bg-danger/8" },
  fatal: { text: "text-danger", dot: "bg-danger", row: "bg-danger/18" },
};

/** Less than this from the end counts as being at the end. */
const SLACK = 4;
/** How far rows dissolve at an edge that has more behind it. */
const FADE = 24;
/** Keeps the ring inside: the edges of the feed are masked. */
const ring =
  "focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_srgb,var(--color-leaf)_45%,transparent)]";

/**
 * Tells the scrolling of the reader from that of the list itself, which moves
 * to follow new entries and to keep the place when old ones are dropped.
 */
function useReaderScroll(onLeave: () => void, onReturn: () => void) {
  const state = useRef({ held: false, until: 0, top: 0 });
  const touched = () => {
    state.current.until = Date.now() + 500;
  };
  /** A finger or a dragged scrollbar, until it is let go. */
  function hold(end: "mouseup" | "touchend" | "touchcancel") {
    state.current.held = true;
    addEventListener(
      end,
      () => {
        state.current.held = false;
        touched();
      },
      { once: true },
    );
  }
  /** Leaves at once, before new entries can pull the list back. */
  function up(box: Element) {
    touched();
    if (box.scrollHeight > box.clientHeight && box.scrollTop > 0) onLeave();
  }
  return {
    up,
    handlers: {
      onWheel(event: WheelEvent) {
        if (event.ctrlKey) return;
        if (event.deltaY < 0) up(event.currentTarget);
        else touched();
      },
      onKeyDown(event: KeyboardEvent) {
        if (["ArrowUp", "PageUp", "Home"].includes(event.key))
          up(event.currentTarget);
        else if (["ArrowDown", "PageDown", "End", " "].includes(event.key))
          touched();
      },
      onMouseDown: () => hold("mouseup"),
      onTouchStart() {
        hold("touchend");
        hold("touchcancel");
      },
      onScroll(event: UIEvent) {
        const box = event.currentTarget;
        const moved = box.scrollTop - state.current.top;
        state.current.top = box.scrollTop;
        const { held, until } = state.current;
        if (!moved || (!held && Date.now() > until)) return;
        // Momentum goes on after the finger has left.
        touched();
        const gap = box.scrollHeight - box.scrollTop - box.clientHeight;
        if (moved < 0 && gap > SLACK) onLeave();
        else if (moved > 0 && gap <= SLACK) onReturn();
      },
    },
  };
}

/** Whether `part` begins at `at` of `whole` without gaps. */
function runsAt(
  whole: readonly LogEntry[],
  at: number,
  part: readonly LogEntry[],
) {
  const last = Math.min(whole.length - at, part.length) - 1;
  return whole[at + last].id === part[last].id;
}

/** How many entries left the head of the list; negative if some were added. */
function dropped(before: readonly LogEntry[], after: readonly LogEntry[]) {
  if (!before.length || !after.length) return 0;
  const gone = before.findIndex((entry) => entry.id === after[0].id);
  if (gone > 0 && runsAt(before, gone, after)) return gone;
  const added = after.findIndex((entry) => entry.id === before[0].id);
  if (added > 0 && runsAt(after, added, before)) return -added;
  return 0;
}

/**
 * The number of the first entry, as the virtual list wants it: with it the
 * reader stays put when a capped buffer drops old entries or older ones load.
 */
function useFirstIndex(entries: readonly LogEntry[]) {
  const [kept, setKept] = useState({ entries, first: 1_000_000_000 });
  if (kept.entries === entries) return kept.first;
  const first = kept.first + dropped(kept.entries, entries);
  setKept({ entries, first });
  return first;
}

/** The text with every found word marked. */
function marked(text: string, words: readonly string[]): ReactNode {
  if (!words.length) return text;
  const pattern = words
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  // With one group in the pattern every second part is a match.
  return text.split(new RegExp(`(${pattern})`, "gi")).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="rounded-sm bg-leaf/25 text-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function RecordView({ id, entry }: { id: string; entry: LogEntry }) {
  const { system } = useLocale();
  const text = system.settings;
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const json = JSON.stringify(logRecord(entry), null, 2);
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(""), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <div
      id={id}
      role="group"
      aria-label={system.logs.record}
      className="relative px-3 pt-0.5 pb-2"
    >
      <pre
        className="rounded-xl bg-paper py-2 pr-9 pl-3 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-ink"
      >
        {json}
      </pre>
      <div className="absolute top-1.5 right-4">
        <IconButton label={text.copy} onClick={copy}>
          {state === "copied" ? <Check size={13} /> : <Copy size={13} />}
        </IconButton>
      </div>
      <span role="status" className="sr-only">
        {state === "copied"
          ? text.copied
          : state === "failed"
            ? text.copyFailed
            : ""}
      </span>
    </div>
  );
}

/**
 * A feed of log entries, oldest first, that renders only the rows in view.
 * A row opens into its whole record. It follows new entries until the reader
 * scrolls up or opens a row, and then offers the way back.
 *
 * It shows `entries` as they are: filter them with `useLogFilter` or on a
 * server, from `query` and `levels`.
 */
export function LogViewer({
  label,
  entries,
  query,
  onQueryChange,
  levels,
  onLevelsChange,
  counts,
  follow,
  onFollowChange,
  toolbar,
  empty,
  height = "60dvh",
}: {
  /** Accessible name of the feed, such as "Service logs". */
  label: string;
  entries: readonly LogEntry[];
  query: string;
  onQueryChange: (query: string) => void;
  /** The chosen levels. None chosen shows all of them. */
  levels: readonly LogLevel[];
  onLevelsChange: (levels: LogLevel[]) => void;
  counts?: Partial<Record<LogLevel, number>>;
  /** Leave out to let the viewer keep it; it then starts on. */
  follow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  /** Extra controls, such as a time range. */
  toolbar?: ReactNode;
  empty?: ReactNode;
  /** Height of the feed, as CSS. */
  height?: number | string;
}) {
  const { system, number, date } = useLocale();
  const text = system.logs;
  const id = useId();
  const list = useRef<VirtuosoHandle>(null);
  const feed = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(true);
  const following = follow ?? own;
  const followingNow = useRef(following);
  const [open, setOpen] = useState<ReadonlySet<LogEntry["id"]>>(new Set());
  const [atTop, setAtTop] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const first = useFirstIndex(entries);
  const words = query.split(/\s+/).filter(Boolean);

  // The newest entry the reader has been taken to, to count what came after.
  const newest = entries.at(-1)?.id;
  const [seen, setSeen] = useState(newest);
  if (following && seen !== newest) setSeen(newest);
  const at = following
    ? -1
    : entries.findLastIndex((entry) => entry.id === seen);
  const fresh = at < 0 ? 0 : entries.length - 1 - at;

  function setFollow(next: boolean) {
    if (followingNow.current === next) return;
    followingNow.current = next;
    setOwn(next);
    onFollowChange?.(next);
  }
  const reader = useReaderScroll(
    () => setFollow(false),
    () => setFollow(true),
  );
  const toEnd = () =>
    list.current?.scrollToIndex({ index: "LAST", align: "end" });
  useLayoutEffect(() => {
    followingNow.current = following;
    if (following) toEnd();
  }, [following, entries]);

  function toggle(entry: LogEntry, index: number) {
    const next = new Set(open);
    if (!next.delete(entry.id)) {
      next.add(entry.id);
      // Being read: new entries must not push it away.
      setFollow(false);
      // The record of a row at the bottom would open out of sight. Once it has
      // been measured, bring it in.
      setTimeout(() => list.current?.scrollIntoView({ index }), 60);
    }
    setOpen(next);
  }

  /** Arrows walk the rows, also onto ones that are not rendered yet. */
  function onRowKeyDown(event: KeyboardEvent<HTMLElement>, index: number) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const next = index + step;
    if (next < 0 || next >= entries.length) return;
    const box = event.currentTarget.closest("[data-virtuoso-scroller]")!;
    if (step < 0) reader.up(box);
    list.current?.scrollIntoView({
      index: next,
      done: () =>
        box
          .querySelector<HTMLElement>(`[data-row="${next}"]`)
          ?.focus({ preventScroll: true }),
    });
  }

  return (
    <div className="@container card-surface overflow-hidden bg-panel">
      <div className="flex flex-wrap items-center gap-2 p-3 text-xs">
        <div className="w-full @xl:w-60">
          <SearchField
            label={text.search}
            value={query}
            onChange={onQueryChange}
          />
        </div>
        <div
          role="group"
          aria-label={text.levels}
          className="flex flex-wrap gap-1"
        >
          {logLevels.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={levels.includes(level)}
              onClick={() =>
                onLevelsChange(
                  logLevels.filter(
                    (item) => levels.includes(item) !== (item === level),
                  ),
                )
              }
              className="flex h-7 items-center gap-1.5 rounded-[10px] bg-paper px-2 text-muted hover:text-ink aria-pressed:bg-line aria-pressed:font-medium aria-pressed:text-ink"
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${tones[level].dot}`}
              />
              {level}
              {counts && (
                <span className="text-[11px] font-normal text-muted tabular-nums">
                  {number(counts[level] ?? 0, { notation: "compact" })}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="ml-auto flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
          {toolbar}
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-muted">
              {text.follow}
            </span>
            <Switch
              label={text.followLabel}
              checked={following}
              onChange={setFollow}
            />
          </span>
        </div>
      </div>

      <div ref={feed} className="relative" style={{ height }}>
        {entries.length ? (
          <Virtuoso
            {...reader.handlers}
            ref={list}
            role="log"
            // Read on demand: a live feed would never stop talking.
            aria-live="off"
            aria-label={label}
            className={`font-mono text-[11px] ${ring}`}
            style={{
              height: "100%",
              maskImage: `linear-gradient(to bottom, transparent, black ${atTop ? 0 : FADE}px, black calc(100% - ${atEnd ? 0 : FADE}px), transparent)`,
            }}
            data={entries}
            firstItemIndex={first}
            initialTopMostItemIndex={
              following ? { index: "LAST", align: "end" } : 0
            }
            computeItemKey={(_, entry) => entry.id}
            defaultItemHeight={26}
            increaseViewportBy={200}
            atTopStateChange={setAtTop}
            atBottomStateChange={setAtEnd}
            // Rows are measured after they appear, which moves the end.
            totalListHeightChanged={() => {
              if (followingNow.current) toEnd();
            }}
            itemContent={(numbered, entry) => {
              const index = numbered - first;
              const tone = tones[entry.level];
              const expanded = open.has(entry.id);
              const record = `${id}${entry.id}`;
              const time = new Date(entry.time);
              return (
                <div className={tone.row}>
                  <button
                    type="button"
                    data-row={index}
                    aria-expanded={expanded}
                    aria-controls={expanded ? record : undefined}
                    onClick={() => toggle(entry, index)}
                    onKeyDown={(event) => onRowKeyDown(event, index)}
                    className={`flex h-[26px] w-full items-center gap-2 px-3 text-left hover:bg-line/50 ${ring}`}
                  >
                    <ChevronRight
                      size={12}
                      aria-hidden="true"
                      className={`shrink-0 text-muted ${expanded ? "rotate-90" : ""}`}
                    />
                    <time
                      dateTime={time.toISOString()}
                      title={date(time, {
                        dateStyle: "medium",
                        timeStyle: "medium",
                      })}
                      className="shrink-0 text-muted tabular-nums"
                    >
                      {date(time, {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hourCycle: "h23",
                      })}
                      <span className="hidden @xl:inline">
                        .{String(time.getMilliseconds()).padStart(3, "0")}
                      </span>
                    </time>
                    <span
                      className={`w-10 shrink-0 font-semibold uppercase ${tone.text}`}
                    >
                      {entry.level}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ink">
                      {marked(entry.message, words)}
                    </span>
                  </button>
                  {expanded && <RecordView id={record} entry={entry} />}
                </div>
              );
            }}
          />
        ) : (
          <p className="grid h-full place-items-center px-3 text-center text-xs text-muted">
            {empty ?? system.table.empty}
          </p>
        )}
        {!following && entries.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <Button
              tone="solid"
              className="pointer-events-auto"
              onClick={() => {
                setFollow(true);
                // The button leaves with this click: keep the focus nearby.
                feed.current
                  ?.querySelector<HTMLElement>("[data-virtuoso-scroller]")
                  ?.focus({ preventScroll: true });
              }}
            >
              <ArrowDown size={13} />
              {text.latest}
              {fresh > 0 && (
                <span className="font-normal tabular-nums opacity-80">
                  {text.fresh(number(fresh))}
                </span>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
