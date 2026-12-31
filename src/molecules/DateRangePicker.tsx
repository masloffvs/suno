import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type SyntheticEvent,
} from "react";
import { CalendarClock, ChevronDown } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";
import {
  datePresets,
  resolveDateRange,
  type DateRange,
  type RelativeRange,
} from "./date-range";
import { Field } from "./Field";

const WIDTH = 440;
/** Room under the button that is enough not to open upwards. */
const ROOM = 300;
/** With less than this on both sides the panel covers the button. */
const LEAST = 240;
const EDGE = 8;
const GAP = 4;

/** The value of a `datetime-local` input, in local time. */
function toInput(date: Date) {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** Keeps the panel on the screen, whatever the button does. */
function place(panel: HTMLElement, button: HTMLElement) {
  const at = button.getBoundingClientRect();
  const screenWidth = document.documentElement.clientWidth;
  const screenHeight = window.innerHeight;
  const width = Math.min(WIDTH, screenWidth - EDGE * 2);
  const top = Math.max(at.bottom + GAP, EDGE);
  const bottom = Math.max(screenHeight - at.top + GAP, EDGE);
  const below = screenHeight - top - EDGE;
  const above = screenHeight - bottom - EDGE;
  const cover = Math.max(below, above) < LEAST;
  const down = below >= ROOM || below >= above;
  Object.assign(panel.style, {
    width: width + "px",
    left: Math.max(EDGE, Math.min(at.left, screenWidth - width - EDGE)) + "px",
    top: cover ? EDGE + "px" : down ? top + "px" : "auto",
    bottom: cover || down ? "auto" : bottom + "px",
    maxHeight: (cover ? screenHeight - EDGE * 2 : down ? below : above) + "px",
  });
}

/**
 * A button with the chosen period that opens quick ranges and a custom one,
 * for logs and charts. `resolveDateRange(value)` gives the dates to query.
 */
export function DateRangePicker({
  label,
  value,
  onChange,
  presets = datePresets,
}: {
  /** Accessible name, such as "Period". */
  label: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
  presets?: readonly RelativeRange[];
}) {
  const id = useId();
  const { system, date } = useLocale();
  const text = system.dateRange;
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!open) return;
    const move = () => place(panel.current!, button.current!);
    move();
    window.addEventListener("resize", move);
    window.addEventListener("scroll", move, true);
    return () => {
      window.removeEventListener("resize", move);
      window.removeEventListener("scroll", move, true);
    };
  }, [open]);

  function shown() {
    if ("last" in value) return text.last(value.last, value.unit);
    const range = resolveDateRange(value);
    const year = new Date().getFullYear();
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: "short",
      year:
        range.from.getFullYear() === year && range.to.getFullYear() === year
          ? undefined
          : "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return `${date(range.from, options)} – ${date(range.to, options)}`;
  }
  const current = shown();

  function beforeToggle(event: SyntheticEvent<HTMLDivElement>) {
    const opening = (event.nativeEvent as ToggleEvent).newState === "open";
    setOpen(opening);
    if (!opening) return;
    const range = resolveDateRange(value);
    setFrom(toInput(range.from));
    setTo(toInput(range.to));
    setTried(false);
    place(event.currentTarget, button.current!);
  }

  function toggled(event: SyntheticEvent<HTMLDivElement>) {
    if ((event.nativeEvent as ToggleEvent).newState !== "open") return;
    const root = event.currentTarget;
    (
      root.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      root.querySelector<HTMLElement>("button, input")
    )?.focus();
  }

  function choose(next: DateRange) {
    panel.current!.hidePopover();
    onChange(next);
  }

  // Local time, as the inputs show it. NaN while a field is not filled in.
  const start = new Date(from).getTime();
  const end = new Date(to).getTime();

  function apply() {
    setTried(true);
    if (start < end) choose({ from: start, to: end });
  }

  // Not a <form>: the picker may itself stand inside one.
  function onEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    apply();
  }

  return (
    <div className="inline-flex max-w-full min-w-0">
      <Button
        ref={button}
        tone="secondary"
        className="max-w-full min-w-0"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${current}`}
        title={current}
      >
        <CalendarClock size={14} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{current}</span>
        <ChevronDown size={13} aria-hidden="true" className="shrink-0" />
      </Button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        className="fixed m-0 overflow-y-auto overscroll-contain rounded-[14px] border-0 bg-[light-dark(var(--color-panel),color-mix(in_srgb,var(--color-panel),var(--color-ink)_6%))] p-0 text-left text-xs text-ink shadow-[0_12px_32px_rgb(0_0_0/0.35)] forced-colors:border"
        onBeforeToggle={beforeToggle}
        onToggle={toggled}
        // Escape and Ctrl+A belong to the panel here, not to what is around it.
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="@container">
          <div className="grid gap-3 p-3 @sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
            <div
              role="group"
              aria-labelledby={id + "quick"}
              className="flex flex-wrap content-start gap-1 @sm:flex-col @sm:flex-nowrap"
            >
              <p id={id + "quick"} className="w-full px-2 text-muted">
                {text.quick}
              </p>
              {presets.map((preset) => {
                const active =
                  "last" in value &&
                  value.last === preset.last &&
                  value.unit === preset.unit;
                return (
                  <button
                    key={preset.last + preset.unit}
                    type="button"
                    aria-pressed={active}
                    className={`min-h-7 rounded-[10px] px-2 py-1 text-left ${active ? "bg-leaf/15 font-medium" : "hover:bg-leaf/8"}`}
                    onClick={() => choose(preset)}
                  >
                    {text.last(preset.last, preset.unit)}
                  </button>
                );
              })}
            </div>
            <div
              role="group"
              aria-labelledby={id + "custom"}
              className="grid min-w-0 content-start gap-2"
            >
              <p id={id + "custom"} className="text-muted">
                {text.custom}
              </p>
              <Field
                label={text.from}
                error={tried && Number.isNaN(start) && text.missing}
              >
                {(control) => (
                  <Input
                    {...control}
                    type="datetime-local"
                    className="min-w-0"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    onKeyDown={onEnter}
                  />
                )}
              </Field>
              <Field
                label={text.to}
                error={
                  tried &&
                  (Number.isNaN(end)
                    ? text.missing
                    : start >= end && text.order)
                }
              >
                {(control) => (
                  <Input
                    {...control}
                    type="datetime-local"
                    className="min-w-0"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    onKeyDown={onEnter}
                  />
                )}
              </Field>
              <Button className="justify-self-end" onClick={apply}>
                {text.apply}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
