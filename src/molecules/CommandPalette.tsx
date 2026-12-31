import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { Search, X } from "lucide-react";
import { Button } from "../atoms/Button";
import { Dialog } from "../atoms/Dialog";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";
import { searchCommands, type Command, type CommandHit } from "./command-search";
import { EmptyState, NothingFound } from "./EmptyState";

/** How many ids are remembered; `recentLimit` of them are shown. */
const REMEMBERED = 20;
const PAGE = 8;

const isMac = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Cmd+K on a Mac, Ctrl+K elsewhere. A Latin layout is followed by its letter,
 * any other (Russian, Greek) by the place of the key.
 */
function isShortcut(event: globalThis.KeyboardEvent) {
  const mac = isMac();
  if (!(mac ? event.metaKey : event.ctrlKey)) return false;
  if ((mac ? event.ctrlKey : event.metaKey) || event.altKey || event.shiftKey)
    return false;
  return /^[a-z]$/i.test(event.key)
    ? event.key.toLowerCase() === "k"
    : event.code === "KeyK";
}

const modalIsOpen = () =>
  document.querySelector("dialog:modal") !== null ||
  Array.from(document.querySelectorAll('[aria-modal="true"]')).some((node) =>
    node.checkVisibility(),
  );

function Marked({ title, positions }: Omit<CommandHit, "command">) {
  if (!positions.size) return title;
  const parts: ReactNode[] = [];
  for (let from = 0, to = 1; from < title.length; from = to++) {
    const marked = positions.has(from);
    while (to < title.length && positions.has(to) === marked) to++;
    const part = title.slice(from, to);
    parts.push(
      marked ? (
        <span key={from} className="font-semibold text-leaf">
          {part}
        </span>
      ) : (
        part
      ),
    );
  }
  return parts;
}

/** The button that opens the palette, with the shortcut written on it. */
export function CommandPaletteButton({
  onClick,
  label,
  shortcut = true,
}: {
  onClick: () => void;
  label?: string;
  /** Pass false if the palette has its shortcut turned off. */
  shortcut?: boolean;
}) {
  const { system } = useLocale();
  const mac = isMac();
  return (
    <Button
      tone="secondary"
      className="max-w-full"
      aria-haspopup="dialog"
      aria-keyshortcuts={
        shortcut ? (mac ? "Meta+K" : "Control+K") : undefined
      }
      onClick={onClick}
    >
      <Search size={13} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{label ?? system.commandPalette.button}</span>
      {shortcut && (
        <kbd
          aria-hidden="true"
          className="shrink-0 rounded-md bg-line/70 px-1.5 font-sans text-[10px] text-muted"
        >
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      )}
    </Button>
  );
}

/**
 * Search through everything the app can do, in a dialog. Ctrl/Cmd+K opens and
 * closes it unless another modal is open. The arrows choose, Enter runs; the
 * focus stays in the field. The palette closes before `run` is called, so a
 * command may open a dialog of its own.
 */
export function CommandPalette({
  commands,
  open,
  onOpenChange,
  recent,
  onRecentChange,
  recentLimit = 5,
  shortcut = true,
  label,
  placeholder,
}: {
  commands: readonly Command[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ids of the commands used, the latest first. Without it they are kept while mounted. */
  recent?: readonly string[];
  onRecentChange?: (recent: string[]) => void;
  /** How many recent ones stand on top while nothing is typed; 0 for none. */
  recentLimit?: number;
  shortcut?: boolean;
  label?: string;
  placeholder?: string;
}) {
  const { system, code, number } = useLocale();
  const text = system.commandPalette;
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [own, setOwn] = useState<readonly string[]>([]);
  const used = recent ?? own;
  // The order is taken when the palette opens: nothing jumps while it is shown.
  const [session, setSession] = useState({ open, recent: used });
  if (open !== session.open) {
    setSession({ open, recent: open ? used : session.recent });
    if (open) {
      setQuery("");
      setActive(0);
    }
  }

  useLayoutEffect(() => {
    if (open) list.current!.scrollTop = 0;
  }, [open]);

  useEffect(() => {
    if (!shortcut) return;
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || !isShortcut(event)) return;
      if (open) {
        // Something else may be open above the palette.
        const target = event.target as Node;
        const dialog = root.current!.closest("dialog")!;
        if (target !== document.body && !dialog.contains(target)) return;
      } else if (modalIsOpen()) return;
      event.preventDefault();
      if (!event.repeat) onOpenChange(!open);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, open, onOpenChange]);

  const searching = query.trim() !== "";
  const hits = searchCommands(commands, query, {
    code,
    recent: session.recent,
  });
  const sections: { key: string; title?: string; hits: CommandHit[] }[] = [];
  let rest = hits;
  if (!searching) {
    const latest = session.recent
      .flatMap((last) => hits.find((hit) => hit.command.id === last) ?? [])
      .slice(0, recentLimit);
    if (latest.length) {
      sections.push({ key: "recent", title: text.recent, hits: latest });
      rest = hits.filter((hit) => !latest.includes(hit));
    }
  }
  // Groups come in the order of their first command, so the best fit leads.
  for (const group of new Set(rest.map((hit) => hit.command.group)))
    sections.push({
      key: `group:${group ?? ""}`,
      title: group,
      hits: rest.filter((hit) => hit.command.group === group),
    });
  const rows = sections.flatMap((section) => section.hits);
  const current = Math.min(active, rows.length - 1);
  const optionId = (index: number) => `${id}-option-${index}`;

  function type(value: string) {
    setQuery(value);
    setActive(0);
    list.current!.scrollTop = 0;
  }

  function select(command: Command) {
    const next = [command.id, ...used.filter((item) => item !== command.id)];
    next.length = Math.min(next.length, REMEMBERED);
    // Closed first: the focus goes back, and then the command may move it.
    flushSync(() => {
      setOwn(next);
      onRecentChange?.(next);
      onOpenChange(false);
    });
    command.run();
  }

  function move(index: number) {
    setActive(index);
    if (index === 0) list.current!.scrollTop = 0;
    else
      document
        .getElementById(optionId(index))
        ?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const last = rows.length - 1;
    const to = {
      ArrowDown: current >= last ? 0 : current + 1,
      ArrowUp: current <= 0 ? last : current - 1,
      PageDown: Math.min(current + PAGE, last),
      PageUp: Math.max(current - PAGE, 0),
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      if (rows.length) move(to);
    } else if (event.key === "Enter") {
      // Otherwise the same press would reach whatever gets the focus next.
      event.preventDefault();
      if (!event.repeat && rows[current]) select(rows[current].command);
    }
  }

  let index = 0;
  return (
    <Dialog
      open={open}
      onClose={() => onOpenChange(false)}
      aria-label={label ?? text.label}
      className="@container mt-[12dvh] w-[min(560px,92vw)] max-h-[80dvh]"
    >
      <div ref={root} className="space-y-1.5 p-2">
        <div className="flex items-center gap-1">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-2.5 text-muted"
            />
            <Input
              ref={input}
              role="combobox"
              aria-label={placeholder ?? text.placeholder}
              aria-autocomplete="list"
              aria-expanded={rows.length > 0}
              aria-controls={`${id}-list`}
              aria-activedescendant={
                rows.length ? optionId(current) : undefined
              }
              placeholder={placeholder ?? text.placeholder}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              // Always focused while open; the highlighted row shows the place.
              className="h-9! pl-8 text-[13px]! focus-visible:shadow-none"
              value={query}
              onChange={(event) => type(event.target.value)}
              onKeyDown={onKeyDown}
            />
          </div>
          <IconButton
            label={system.dialog.close}
            onClick={() => onOpenChange(false)}
          >
            <X size={15} />
          </IconButton>
        </div>

        <div>
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={text.list}
            className="max-h-[min(22rem,calc(80dvh-7rem))] space-y-2 overflow-y-auto overscroll-contain empty:hidden"
          >
            {sections.map((section, place) => (
              <div
                key={section.key}
                role={section.title ? "group" : "presentation"}
                aria-labelledby={
                  section.title ? `${id}-group-${place}` : undefined
                }
              >
                {section.title && (
                  <div
                    id={`${id}-group-${place}`}
                    role="presentation"
                    className="truncate px-2.5 py-1 text-[11px] text-muted"
                  >
                    {section.title}
                  </div>
                )}
                {section.hits.map(({ command, title, positions }) => {
                  const at = index++;
                  const selected = at === current;
                  return (
                    <div
                      key={command.id}
                      id={optionId(at)}
                      role="option"
                      aria-selected={selected}
                      className={`flex cursor-pointer scroll-my-1 items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-[13px] ${selected ? "bg-line" : ""}`}
                      // The focus stays in the field.
                      onMouseDown={(event) => event.preventDefault()}
                      onPointerMove={() => {
                        if (!selected) setActive(at);
                      }}
                      onClick={() => select(command)}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid size-5 shrink-0 place-items-center [&>svg]:size-4 ${selected ? "text-leaf" : "text-muted"}`}
                      >
                        {command.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        <Marked title={title} positions={positions} />
                      </span>
                      {command.hint && (
                        <span className="max-w-[40%] shrink-0 truncate text-[11px] text-muted">
                          {command.hint}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {!rows.length &&
            (searching ? (
              <NothingFound
                size="compact"
                query={query}
                onReset={() => {
                  type("");
                  input.current!.focus();
                }}
              />
            ) : (
              <EmptyState size="compact" icon={<Search />} title={text.empty} />
            ))}
        </div>

        <p role="status" className="sr-only">
          {searching && rows.length > 0
            ? text.count(rows.length, number(rows.length))
            : ""}
        </p>
        <p
          aria-hidden="true"
          className="flex gap-3 px-2.5 text-[10px] text-muted @max-sm:hidden"
        >
          <span>↑↓ {text.move}</span>
          <span>Enter {text.run}</span>
          <span>Esc {text.close}</span>
        </p>
      </div>
    </Dialog>
  );
}
