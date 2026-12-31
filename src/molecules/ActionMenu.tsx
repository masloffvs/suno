import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { Ellipsis, LoaderCircle } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export type MenuAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  tone?: "danger";
};

const ITEM = 30;

/**
 * A «⋯» button with a list of actions, for table rows and cards.
 * The menu is a native popover, so scroll containers do not clip it.
 */
export function ActionMenu({
  label,
  actions,
  busy = false,
}: {
  /** Accessible name of the button, for example «Действия: Летний запуск». */
  label: string;
  actions: MenuAction[];
  /** Shows a spinner in place of the button. */
  busy?: boolean;
}) {
  const id = useId();
  const { system } = useLocale();
  const button = useRef<HTMLSpanElement>(null);
  const cleanup = useRef<() => void>(undefined);

  if (busy)
    return (
      <span
        role="status"
        aria-label={system.menu.busy(label)}
        className="inline-grid size-6 place-items-center"
      >
        <LoaderCircle size={14} className="animate-spin text-leaf" />
      </span>
    );

  /** Under the button, or above it when there is no room below. */
  function place(event: SyntheticEvent<HTMLDivElement>) {
    if ((event.nativeEvent as ToggleEvent).newState !== "open") return;
    const menu = event.currentTarget;
    const at = button.current!.getBoundingClientRect();
    const height = actions.length * ITEM + 10;
    const below = at.bottom + height + 4 <= window.innerHeight;
    menu.style.top = (below ? at.bottom + 4 : at.top - height - 4) + "px";
    menu.style.right = document.documentElement.clientWidth - at.right + "px";
  }

  function toggled(event: SyntheticEvent<HTMLDivElement>) {
    cleanup.current?.();
    cleanup.current = undefined;
    if ((event.nativeEvent as ToggleEvent).newState !== "open") return;
    const menu = event.currentTarget;
    menu.querySelector<HTMLButtonElement>("button:enabled")?.focus();
    // A menu left behind by a scrolled row would point at the wrong one.
    const close = () => menu.hidePopover();
    window.addEventListener("scroll", close, { capture: true, once: true });
    window.addEventListener("resize", close, { once: true });
    cleanup.current = () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Escape and Ctrl+A belong to the menu here, not to the table around it.
    event.stopPropagation();
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button:enabled",
      ),
    ];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(current + step + items.length) % items.length]?.focus();
  }

  return (
    <span ref={button} className="inline-block align-middle">
      <IconButton label={label} popoverTarget={id} aria-haspopup="menu">
        <Ellipsis size={15} />
      </IconButton>
      <div
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className="suno-menu"
        onBeforeToggle={place}
        onToggle={toggled}
        onKeyDown={onKeyDown}
      >
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            role="menuitem"
            disabled={action.disabled}
            className={`flex h-[30px] items-center gap-2 rounded-[10px] px-2.5 text-xs enabled:hover:bg-paper focus-visible:bg-paper disabled:opacity-40 ${action.tone === "danger" ? "text-[#e5484d]" : ""}`}
            onClick={(event) => {
              event.currentTarget
                .closest<HTMLElement>(".suno-menu")!
                .hidePopover();
              action.onSelect();
            }}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </div>
    </span>
  );
}
