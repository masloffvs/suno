import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "framer-motion";

export type Tab<Id extends string = string> = {
  id: Id;
  label: string;
  icon?: ReactNode;
  /** A short extra such as a count. */
  badge?: ReactNode;
  disabled?: boolean;
  content: ReactNode;
};

/** Sections of one place, one at a time. For a plain choice use Segments. */
export function Tabs<Id extends string>({
  label,
  items,
  value,
  onChange,
  keepMounted = false,
}: {
  /** Accessible name of the row of tabs. */
  label: string;
  items: readonly Tab<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Hides inactive sections instead of removing them, so they keep state. */
  keepMounted?: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The row scrolls when it does not fit; the page itself should not move.
    const row = list.current!;
    const tab = row.querySelector<HTMLElement>("[aria-selected=true]");
    if (!tab) return;
    const left = tab.offsetLeft - 24;
    const right = tab.offsetLeft + tab.offsetWidth + 24 - row.clientWidth;
    if (row.scrollLeft > left) row.scrollLeft = left;
    else if (row.scrollLeft < right) row.scrollLeft = right;
  }, [value]);

  function onKeyDown(event: KeyboardEvent) {
    const enabled = items.filter((item) => !item.disabled);
    const at = enabled.findIndex((item) => item.id === value);
    const next = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: -1,
    }[event.key];
    if (next === undefined || !enabled.length) return;
    event.preventDefault();
    const target = enabled.at(next % enabled.length)!;
    onChange(target.id);
    document.getElementById(id + target.id)?.focus({ preventScroll: true });
  }

  return (
    <div>
      <motion.div
        ref={list}
        // Tells the moving underline that this row may be scrolled.
        layoutScroll
        role="tablist"
        aria-label={label}
        className="relative flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]"
        onKeyDown={onKeyDown}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              id={id + item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={
                active || keepMounted ? `${id}${item.id}-panel` : undefined
              }
              tabIndex={active ? 0 : -1}
              disabled={item.disabled}
              onClick={() => onChange(item.id)}
              className="suno-tab relative flex h-9 shrink-0 items-center gap-1.5 px-2.5 text-xs whitespace-nowrap text-muted enabled:hover:text-ink disabled:opacity-40 aria-selected:font-medium aria-selected:text-ink"
            >
              {item.icon}
              {item.label}
              {item.badge != null && (
                <span className="rounded-full bg-line px-1.5 text-[11px] text-muted tabular-nums">
                  {item.badge}
                </span>
              )}
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : id}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-leaf"
                />
              )}
            </button>
          );
        })}
      </motion.div>
      {items
        .filter((item) => keepMounted || item.id === value)
        .map((item) => (
          <div
            key={item.id}
            id={`${id}${item.id}-panel`}
            role="tabpanel"
            aria-labelledby={id + item.id}
            tabIndex={0}
            hidden={item.id !== value}
            className="rounded-lg pt-3"
          >
            {item.content}
          </div>
        ))}
    </div>
  );
}
