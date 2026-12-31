import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** What a rejected promise said, to show next to our own words. */
export const reasonOf = (reason: unknown) =>
  reason instanceof Error ? reason.message : "";

/**
 * Work on the rows of a list: which of them wait for the server, what went
 * wrong, and where the focus goes when a row leaves with its button.
 * `ids` are the rows there are now.
 */
export function useRowTasks(ids: readonly string[]) {
  const [busy, setBusy] = useState<ReadonlySet<string>>(() => new Set());
  const [failure, setFailure] = useState<{
    title: string;
    reason: string;
  } | null>(null);
  /** Give it `tabIndex={-1}` and put the list inside. */
  const region = useRef<HTMLDivElement>(null);
  const leaving = useRef(new Set<string>());

  useEffect(() => {
    for (const id of leaving.current) {
      if (ids.includes(id)) continue;
      leaving.current.delete(id);
      // The virtual table drops the row a frame after its items change.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) region.current?.focus();
        }),
      );
    }
  });

  async function run(
    id: string,
    title: string,
    action: () => unknown,
    removes = false,
  ) {
    setBusy((set) => new Set(set).add(id));
    setFailure(null);
    if (removes) leaving.current.add(id);
    try {
      await action();
    } catch (reason) {
      leaving.current.delete(id);
      setFailure({ title, reason: reasonOf(reason) });
    } finally {
      setBusy((set) => {
        const next = new Set(set);
        next.delete(id);
        return next;
      });
    }
  }

  return { busy, failure, dismiss: () => setFailure(null), run, region };
}

/** Whether the element has room for all the columns of a table. */
export function useWide(ref: RefObject<HTMLElement | null>, min: number) {
  const [wide, setWide] = useState(true);
  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () => {
      // Zero means hidden, which says nothing about the room there is.
      if (element.clientWidth) setWide(element.clientWidth >= min);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, min]);
  return wide;
}
