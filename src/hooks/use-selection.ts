import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

export type SelectionKey = string | number;

export function useSelection<K extends SelectionKey>() {
  const [selected, setSelected] = useState<ReadonlySet<K>>(() => new Set());
  /** Where a Shift range starts: the last row picked on its own. */
  const anchor = useRef<K | null>(null);
  function set(ids: readonly K[], on: boolean) {
    setSelected((previous) => {
      const result = new Set(previous);
      for (const id of ids) {
        if (on) result.add(id);
        else result.delete(id);
      }
      return result;
    });
  }
  /** `order` is every id as it is shown, so a range may span several pages. */
  function toggle(id: K, on: boolean, range: boolean, order: readonly K[]) {
    const from = anchor.current === null ? -1 : order.indexOf(anchor.current);
    const to = order.indexOf(id);
    if (range && from >= 0 && to >= 0) {
      set(order.slice(Math.min(from, to), Math.max(from, to) + 1), on);
    } else {
      set([id], on);
      anchor.current = id;
    }
  }
  function clear() {
    anchor.current = null;
    setSelected(new Set<K>());
  }
  return { selected, set, toggle, clear };
}
export type Selection<K extends SelectionKey> = ReturnType<
  typeof useSelection<K>
>;

const interactive = "a, button, input, label, select, textarea";

/**
 * Pointer and keyboard gestures for selectable rows: press and drag down the
 * checkbox column, Shift for a range, Ctrl/⌘ click on a row, Ctrl+A, Escape.
 */
export function useRowSelection<K extends SelectionKey>(
  selection: Selection<K>,
  order: readonly K[],
) {
  const drag = useRef<{ on: boolean; last: K } | null>(null);
  const pointer = useRef("mouse");
  const toggle = (id: K, range: boolean) =>
    selection.toggle(id, !selection.selected.has(id), range, order);

  /** For the cell holding the checkbox; give the checkbox no pointer events. */
  const cell = (id: K) => ({
    "data-select-cell": true,
    onPointerDown(event: PointerEvent) {
      pointer.current = event.pointerType;
      // A finger dragging here means scrolling; it selects on click instead.
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      event.preventDefault();
      drag.current = { on: !selection.selected.has(id), last: id };
      toggle(id, event.shiftKey);
      window.addEventListener("pointerup", () => (drag.current = null), {
        once: true,
      });
    },
    onClick(event: MouseEvent) {
      // detail is 0 for the keyboard, which reaches the checkbox by itself.
      if (event.detail && pointer.current !== "mouse")
        toggle(id, event.shiftKey);
    },
  });

  const row = (id: K) => ({
    onPointerEnter(event: PointerEvent) {
      const current = drag.current;
      if (!current || !(event.buttons & 1)) return;
      // Fill the gap too: a fast pointer skips rows.
      const from = order.indexOf(current.last);
      const to = order.indexOf(id);
      if (from < 0 || to < 0) return;
      selection.set(
        order.slice(Math.min(from, to), Math.max(from, to) + 1),
        current.on,
      );
      current.last = id;
    },
    onMouseDown(event: MouseEvent) {
      if (event.shiftKey) event.preventDefault();
    },
    onClick(event: MouseEvent) {
      if (!(event.shiftKey || event.ctrlKey || event.metaKey)) return;
      const target = event.target as Element;
      if (target.closest(`${interactive}, [data-select-cell]`)) return;
      toggle(id, event.shiftKey);
    },
  });

  const container = {
    onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") selection.clear();
      else if ((event.ctrlKey || event.metaKey) && event.code === "KeyA") {
        event.preventDefault();
        selection.set(order, true);
      }
    },
  };
  return { cell, row, container };
}
