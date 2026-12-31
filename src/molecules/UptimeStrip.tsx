import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";
import type { UptimePoint } from "./health";
import { formatLatency, formatUptime, healthLooks } from "./health-look";

/** How far bars dissolve at an edge that has more behind it. */
const FADE = 28;
/** Points at least this far apart are days, and are named without a time. */
const DAY_APART = 20 * 3_600_000;

type Props = {
  /** Accessible name, such as "Orders: history". */
  label: string;
  /** Oldest first, each with its own `time`. */
  history: readonly UptimePoint[];
  /** Height of the bars. */
  size?: "compact" | "normal";
};

/**
 * A bar per check or period, the newest at the end. The line under the bars
 * says what the pointed one holds; the keyboard walks them with the arrows.
 * A strip that does not fit scrolls, and fades where there is more.
 */
export function UptimeStrip(props: Props) {
  const { system } = useLocale();
  return props.history.length ? (
    <Bars {...props} />
  ) : (
    <p className="text-[11px] text-muted">{system.health.noHistory}</p>
  );
}

function Bars({ label, history, size = "normal" }: Props) {
  const { system, number, date } = useLocale();
  const text = system.health;
  const box = useRef<HTMLDivElement>(null);
  /** A reader at the newest bar stays there when more arrive. */
  const atEnd = useRef(true);
  const [more, setMore] = useState({ back: false, forward: false });
  // By time, so that it stays on its bar when the history moves on.
  const [picked, setPicked] = useState<UptimePoint["time"] | null>(null);
  const found = history.findIndex((point) => point.time === picked);
  const last = history.length - 1;
  const at = found < 0 ? last : found;

  function measure() {
    const { scrollLeft, scrollWidth, clientWidth } = box.current!;
    const back = scrollLeft > 1,
      forward = scrollLeft + clientWidth < scrollWidth - 1;
    atEnd.current = !forward;
    setMore((old) =>
      old.back === back && old.forward === forward ? old : { back, forward },
    );
  }
  function settle() {
    if (atEnd.current) box.current!.scrollLeft = box.current!.scrollWidth;
    measure();
  }
  useLayoutEffect(settle, [history.length, history[last]!.time]);
  useEffect(() => {
    const observer = new ResizeObserver(settle);
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const daily = history.every(
    (point, i) =>
      !i || +new Date(point.time) - +new Date(history[i - 1]!.time) >= DAY_APART,
  );
  const when = (point: UptimePoint) =>
    date(
      new Date(point.time),
      daily
        ? { day: "numeric", month: "short" }
        : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
    );
  const describe = (point: UptimePoint) =>
    [
      when(point),
      text.states[point.state],
      point.uptime !== undefined && formatUptime(point.uptime, number),
      point.latencyMs !== undefined && formatLatency(point.latencyMs, number),
      point.note,
    ]
      .filter(Boolean)
      .join(" · ");

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") return setPicked(null);
    const next = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      PageDown: at - 10,
      PageUp: at + 10,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = Math.min(last, Math.max(0, next));
    setPicked(history[index]!.time);
    // Into view, clear of the fade; the page itself does not move.
    const row = box.current!;
    const bar = row.children[index] as HTMLElement;
    const left = bar.offsetLeft - FADE;
    const right = bar.offsetLeft + bar.offsetWidth + FADE - row.clientWidth;
    if (row.scrollLeft > left) row.scrollLeft = left;
    else if (row.scrollLeft < right) row.scrollLeft = right;
  }

  function point(event: PointerEvent) {
    const bar = (event.target as Element).closest<HTMLElement>("[data-index]");
    if (bar) setPicked(history[Number(bar.dataset.index)]!.time);
  }

  const page = (side: 1 | -1) =>
    box.current!.scrollBy({
      left: side * box.current!.clientWidth * 0.8,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  return (
    <div className="min-w-0">
      {/* The ring is out here: the mask of the bars would cut it. */}
      <div className="rounded-md has-focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-leaf)_24%,transparent)]">
        <div
          ref={box}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={history.length}
          aria-valuenow={at + 1}
          aria-valuetext={describe(history[at]!)}
          className={`relative flex gap-0.5 overflow-x-auto [scrollbar-width:none] focus-visible:shadow-none ${size === "compact" ? "h-6" : "h-8"}`}
          style={{
            maskImage: `linear-gradient(to right, transparent, black ${more.back ? FADE : 0}px, black calc(100% - ${more.forward ? FADE : 0}px), transparent)`,
          }}
          onScroll={measure}
          onKeyDown={onKeyDown}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={(event) => {
            // A tapped bar stays; so does the one the keyboard is on.
            if (
              event.pointerType === "mouse" &&
              !event.currentTarget.matches(":focus-visible")
            )
              setPicked(null);
          }}
          onFocus={() => setPicked((old) => old ?? history[last]!.time)}
          onBlur={() => setPicked(null)}
        >
          {history.map((item, i) => (
            <span
              key={item.time}
              data-index={i}
              // A few bars keep to the end instead of growing wide.
              className={`flex h-full max-w-3 min-w-1.5 flex-1 items-end rounded-[3px] first:ml-auto ${picked !== null && i === found ? "bg-ink/20 forced-colors:outline" : healthLooks[item.state].slot}`}
            >
              <span
                className={`w-full rounded-[3px] forced-colors:bg-[CanvasText] ${healthLooks[item.state].bar}`}
              />
            </span>
          ))}
        </div>
      </div>
      <div className="mt-1 flex items-start gap-1">
        {/* The slider says the same to a screen reader. */}
        <p
          aria-hidden="true"
          className="min-h-6 min-w-0 flex-1 py-1 text-[11px] leading-4 text-muted tabular-nums wrap-anywhere"
        >
          {picked !== null && found >= 0 ? (
            <span className="text-ink">{describe(history[found]!)}</span>
          ) : last ? (
            `${when(history[0]!)} — ${when(history[last]!)}`
          ) : (
            when(history[0]!)
          )}
        </p>
        {(more.back || more.forward) && (
          // For the pointer: the keyboard scrolls by walking the bars.
          <div className="flex shrink-0">
            <IconButton
              label={text.earlier}
              tabIndex={-1}
              disabled={!more.back}
              onClick={() => page(-1)}
            >
              <ChevronLeft size={14} />
            </IconButton>
            <IconButton
              label={text.later}
              tabIndex={-1}
              disabled={!more.forward}
              onClick={() => page(1)}
            >
              <ChevronRight size={14} />
            </IconButton>
          </div>
        )}
      </div>
    </div>
  );
}
