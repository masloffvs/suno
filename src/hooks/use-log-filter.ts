import { useDeferredValue, useMemo, useState } from "react";
import { logRecord, type LogEntry, type LogLevel } from "../molecules/log";

/** What a search looks in. Made once for an entry: thousands are searched. */
const texts = new WeakMap<LogEntry, string>();
function textOf(entry: LogEntry) {
  let text = texts.get(entry);
  if (text === undefined) {
    text =
      `${entry.level} ${entry.message} ${JSON.stringify(logRecord(entry))}`.toLowerCase();
    texts.set(entry, text);
  }
  return text;
}

/**
 * Level filter and text search of a LogViewer, for entries that are already in
 * the browser. To filter on a server keep `query` and `levels` yourself and
 * pass what it returns. Every word has to be found; no chosen level means all.
 */
export function useLogFilter(entries: readonly LogEntry[]) {
  const [query, setQuery] = useState("");
  const [levels, setLevels] = useState<readonly LogLevel[]>([]);
  // Typing stays quick while a long list is searched.
  const wanted = useDeferredValue(query);

  const found = useMemo(() => {
    const words = wanted.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return entries;
    return entries.filter((entry) => {
      const text = textOf(entry);
      return words.every((word) => text.includes(word));
    });
  }, [entries, wanted]);

  /** What each level would show with the search as it is. */
  const counts = useMemo(() => {
    const counts: Partial<Record<LogLevel, number>> = {};
    for (const { level } of found) counts[level] = (counts[level] ?? 0) + 1;
    return counts;
  }, [found]);

  const results = useMemo(
    () =>
      levels.length
        ? found.filter((entry) => levels.includes(entry.level))
        : found,
    [found, levels],
  );

  return { results, counts, query, setQuery, levels, setLevels };
}
