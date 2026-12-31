import { AnimatePresence, motion } from "framer-motion";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useTopLayer } from "../hooks/use-top-layer";
import { useLocale } from "../i18n";
import {
  ToastCard,
  type ToastAction,
  type ToastData,
  type ToastTone,
} from "./ToastCard";

export type { ToastAction, ToastTone };

export type ToastOptions = {
  /** Replaces the toast with this id: how "pending" becomes its outcome. */
  id?: string;
  description?: string;
  /** A button such as "Undo". The toast closes when it is pressed. */
  action?: ToastAction;
  /** Milliseconds on screen; 0 stays until it is closed. */
  duration?: number;
};
type Show = (title: string, options?: ToastOptions) => string;
export type ToastApi = Record<ToastTone, Show> & {
  /** Without an id, closes all of them. */
  dismiss: (id?: string) => void;
};

const Context = createContext<ToastApi | null>(null);

export function useToast() {
  const api = useContext(Context);
  if (!api) throw new Error("useToast needs a ToastProvider above it");
  return api;
}

const corner =
  "pointer-events-none fixed top-auto right-3 bottom-3 left-auto m-0 w-90 max-w-[calc(100vw-1.5rem)] overflow-visible border-0 bg-transparent p-0 text-ink";

/** Unique across providers, so an id never points at someone else's toast. */
let serial = 0;

/**
 * Short notices in the corner of the window, above dialogs and drawers. Put it
 * inside the `data-theme` element. F8 moves the keyboard to the newest one,
 * Escape closes the focused one.
 */
export function ToastProvider({
  limit = 3,
  duration = 5000,
  children,
}: {
  /** How many are on screen. The oldest finished one gives way to a new one. */
  limit?: number;
  /** For info and success; errors and toasts with an action stay at least 8 s. */
  duration?: number;
  children: ReactNode;
}) {
  const { system } = useLocale();
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const api = useMemo<ToastApi>(() => {
    const show =
      (tone: ToastTone): Show =>
      (title, options = {}) => {
        const version = ++serial;
        const id = options.id ?? `toast-${version}`;
        const slow = tone === "error" || options.action;
        const next: ToastData = {
          id,
          version,
          tone,
          title,
          description: options.description,
          action: options.action,
          duration:
            options.duration ??
            (tone === "pending"
              ? 0
              : slow
                ? Math.max(duration, 8000)
                : duration),
        };
        setToasts((list) => {
          const at = list.findIndex((toast) => toast.id === id);
          // On screen it changes in place; a hidden one comes back as new.
          if (at >= 0 && at >= list.length - limit)
            return list.map((toast) => (toast.id === id ? next : toast));
          const all = [...list.filter((toast) => toast.id !== id), next];
          let extra = all.length - limit;
          // Work still going on is not dropped, only hidden until there is room.
          return all.filter((toast) => {
            if (extra <= 0 || toast === next || toast.tone === "pending")
              return true;
            extra--;
            return false;
          });
        });
        return id;
      };
    return {
      info: show("info"),
      success: show("success"),
      error: show("error"),
      pending: show("pending"),
      dismiss: (id) =>
        setToasts((list) =>
          id === undefined ? [] : list.filter((toast) => toast.id !== id),
        ),
    };
  }, [limit, duration]);

  const anchor = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /** Where the keyboard was before it came to the toasts. */
  const from = useRef<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [away, setAway] = useState(false);
  const release = useCallback(() => {
    setHovered(false);
    setFocused(false);
  }, []);
  const box = useTopLayer(anchor, corner, release);
  const shown = toasts.slice(-limit);

  /** A removed element sends no blur or pointerleave, so they are asked. */
  const resync = useCallback(() => {
    setHovered(!!list.current?.querySelector("li:hover"));
    setFocused(!!list.current?.contains(document.activeElement));
  }, []);

  // Nobody reads a notice in a tab that is not on screen.
  useEffect(() => {
    const sync = () => setAway(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    const jump = (event: globalThis.KeyboardEvent) => {
      const newest = list.current?.lastElementChild?.querySelector("button");
      if (event.key !== "F8" || !newest) return;
      event.preventDefault();
      newest.focus();
    };
    document.addEventListener("keydown", jump);
    return () => document.removeEventListener("keydown", jump);
  }, []);

  /*
   * Read out from live regions that exist before their text does: the cards
   * themselves come and go, and screen readers miss that.
   */
  const [spoken, setSpoken] = useState<
    { key: number; urgent: boolean; text: string }[]
  >([]);
  const said = useRef(new Set<number>());
  useEffect(() => {
    for (const toast of toasts) {
      const { version: key, action } = toast;
      if (said.current.has(key)) continue;
      said.current.add(key);
      const text = [
        `${system.toast[toast.tone]}: ${toast.title}`,
        toast.description,
        action && system.toast.action(action.label),
      ]
        .filter(Boolean)
        .join(". ");
      const urgent = toast.tone === "error";
      setTimeout(
        () => setSpoken((all) => [...all, { key, urgent, text }]),
        150,
      );
      setTimeout(
        () => setSpoken((all) => all.filter((item) => item.key !== key)),
        7000,
      );
    }
  }, [toasts, system]);

  /** Closing by hand must not leave the keyboard on a card that is going. */
  function close(id: string) {
    const active = document.activeElement as HTMLElement | null;
    const card = active?.closest<HTMLElement>("[data-toast]");
    if (card?.dataset.toast === id && list.current?.contains(card)) {
      // Only the keyboard moves on to the next card: focus left there by a
      // click would stop the clock for good.
      const other = active!.matches(":focus-visible")
        ? Array.from(list.current.children)
            .reverse()
            .find((item) => (item as HTMLElement).dataset.toast !== id)
        : undefined;
      (other?.querySelector("button") ?? from.current)?.focus();
      if (document.activeElement === active) active!.blur();
    }
    api.dismiss(id);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    // Otherwise the dialog or the panel underneath would close too.
    event.preventDefault();
    event.stopPropagation();
    const card = (event.target as Element).closest<HTMLElement>("[data-toast]");
    if (card) close(card.dataset.toast!);
  }

  return (
    <Context value={api}>
      <span ref={anchor} hidden />
      {children}
      {box &&
        createPortal(
          <>
            <section
              aria-label={shown.length ? system.toast.region : undefined}
              aria-keyshortcuts="F8"
              onKeyDown={onKeyDown}
            >
              <motion.ol
                ref={list}
                layoutRoot
                className="flex flex-col gap-2"
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                onFocus={(event) => {
                  const before = event.relatedTarget as HTMLElement | null;
                  if (!event.currentTarget.contains(before))
                    from.current = before;
                  setFocused(true);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    setFocused(false);
                }}
              >
                <AnimatePresence onExitComplete={resync}>
                  {shown.map((toast) => (
                    <ToastCard
                      key={toast.id}
                      toast={toast}
                      paused={hovered || focused || away}
                      onExpire={api.dismiss}
                      onClose={close}
                      onAction={({ id, action }) => {
                        // Closed first: the action may reuse the id.
                        close(id);
                        action!.onClick();
                      }}
                    />
                  ))}
                </AnimatePresence>
              </motion.ol>
            </section>
            {[false, true].map((urgent) => (
              <div
                key={String(urgent)}
                className="sr-only"
                aria-live={urgent ? "assertive" : "polite"}
              >
                {spoken
                  .filter((item) => item.urgent === urgent)
                  .map((item) => (
                    <p key={item.key}>{item.text}</p>
                  ))}
              </div>
            ))}
          </>,
          box,
        )}
    </Context>
  );
}
