import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { GripVertical } from "lucide-react";
import { useLocale } from "../i18n";
import {
  clampSpan,
  fitLayout,
  nudge,
  rowCount,
  sameLayout,
  settleLayout,
  stackLayout,
  type WidgetLimits,
  type WidgetPosition,
} from "./widget-grid";

export type { WidgetPosition, WidgetSpan } from "./widget-grid";

/** Room for the content in pixels, and the size of the widget in cells. */
export type WidgetBox = { width: number; height: number; w: number; h: number };

export type Widget = WidgetLimits & {
  title: string;
  icon?: ReactNode;
  /** Controls in the header, such as a menu. */
  actions?: ReactNode;
  /**
   * A function gets the room there is, to show what fits in it rather than
   * scroll: a chart of the right height, fewer rows, or only the main figure.
   */
  content: ReactNode | ((box: WidgetBox) => ReactNode);
};

/** "e" changes the width, "s" the height, "se" both. */
type Edge = "e" | "s" | "se";
type Mode = "move" | Edge;
type Rect = { left: number; top: number; width: number; height: number };
type Drag = { id: string; box: Rect; layout: WidgetPosition[]; rows: number };

const HEADER = 36,
  PADDING = 12,
  SCROLL_ZONE = 56;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function scrollParent(node: HTMLElement) {
  for (let el = node.parentElement; el; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (/auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight)
      return el;
  }
  return document.scrollingElement as HTMLElement;
}

/**
 * A grid of widgets that the user moves by their headers and resizes by the
 * right and bottom edges. Widgets float up, so there are no empty rows.
 *
 * `layout` is plain data: keep it in state and store it where you like.
 */
export function WidgetLayout({
  label,
  widgets,
  layout,
  onLayoutChange,
  columns = 12,
  rowHeight = 72,
  gap = 12,
  stackBelow = 640,
  locked = false,
}: {
  /** Accessible name of the grid. */
  label: string;
  widgets: readonly Widget[];
  layout: readonly WidgetPosition[];
  onLayoutChange: (layout: WidgetPosition[]) => void;
  columns?: number;
  rowHeight?: number;
  gap?: number;
  /** Narrower than this the widgets stand in one column and cannot be moved. */
  stackBelow?: number;
  /** Hides the handles, so nothing can be moved or resized. */
  locked?: boolean;
}) {
  const { system } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const change = useRef(onLayoutChange);
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [said, setSaid] = useState("");
  const helpId = useId();

  useLayoutEffect(() => {
    const node = root.current!;
    // A hidden grid measures 0; keeping the last width keeps the widgets.
    const measure = (next: number) => next > 0 && setWidth(next);
    measure(node.clientWidth);
    const observer = new ResizeObserver(([entry]) =>
      measure(entry.contentRect.width),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    change.current = onLayoutChange;
  });
  useEffect(() => () => stop.current?.(), []);

  const stacked = width < stackBelow;
  const editable = !locked && !stacked;
  const count = stacked ? 1 : columns;
  const fitted = fitLayout(layout, widgets, columns);
  const shown = stacked ? stackLayout(fitted) : (drag?.layout ?? fitted);
  const column = (width - gap * (count - 1)) / count;
  const stepX = column + gap,
    stepY = rowHeight + gap;
  const rect = (item: WidgetPosition): Rect => ({
    left: item.x * stepX,
    top: item.y * stepY,
    width: item.w * stepX - gap,
    height: item.h * stepY - gap,
  });
  const positions = new Map(shown.map((item) => [item.id, item]));
  const rows = Math.max(rowCount(shown), drag?.rows ?? 0);

  function announce(item: WidgetPosition) {
    setSaid(system.widgets.position(item.x + 1, item.y + 1, item.w, item.h));
  }

  function commit(next: WidgetPosition[]) {
    if (sameLayout(fitted, next)) return false;
    // Places of widgets that are hidden for now are kept for their return.
    const present = new Set(next.map((item) => item.id));
    change.current([
      ...next,
      ...layout.filter((item) => !present.has(item.id)),
    ]);
    return true;
  }

  function begin(event: ReactPointerEvent, widget: Widget, mode: Mode) {
    if (!editable || event.button !== 0 || stop.current) return;
    const handle = event.currentTarget as HTMLElement;
    const node = root.current!;
    const item = fitted.find((i) => i.id === widget.id)!;
    const from = rect(item);
    const origin = node.getBoundingClientRect();
    const startRows = rowCount(fitted);
    const grabX = event.clientX - origin.left - from.left;
    const grabY = event.clientY - origin.top - from.top;
    const min = clampSpan({ w: 0, h: 0 }, widget, columns);
    const max = clampSpan({ w: columns, h: 1e6 }, widget, columns);
    const scroller = scrollParent(node);
    let pointer = { x: event.clientX, y: event.clientY };
    let next = fitted;
    let frame = 0;

    function update() {
      const { left, top } = node.getBoundingClientRect();
      const x = pointer.x - left - grabX,
        y = pointer.y - top - grabY;
      let box = from;
      let target = item;
      if (mode === "move") {
        box = {
          ...from,
          left: Math.min(width - from.width, Math.max(0, x)),
          // Without the limit, auto-scrolling would never reach the end.
          top: Math.min(startRows * stepY, Math.max(0, y)),
        };
        target = {
          ...item,
          x: Math.round(box.left / stepX),
          y: Math.round(box.top / stepY),
        };
      } else {
        // How far the pointer is from where it took the edge.
        const dx = x - from.left,
          dy = y - from.top;
        const limit = Math.min(max.w, columns - item.x);
        box = {
          ...from,
          width: mode.includes("e")
            ? Math.min(
                limit * stepX - gap,
                Math.max(min.w * stepX - gap, from.width + dx),
              )
            : from.width,
          height: mode.includes("s")
            ? Math.min(
                max.h * stepY - gap,
                Math.max(min.h * stepY - gap, from.height + dy),
              )
            : from.height,
        };
        target = {
          ...item,
          w: Math.round((box.width + gap) / stepX),
          h: Math.round((box.height + gap) / stepY),
        };
      }
      next = settleLayout(fitted, target);
      setDrag({ id: item.id, box, layout: next, rows: startRows });
    }

    function autoScroll() {
      const page = scroller === document.scrollingElement;
      const view = page
        ? { top: 0, bottom: window.innerHeight }
        : scroller.getBoundingClientRect();
      const up = view.top + SCROLL_ZONE - pointer.y,
        down = pointer.y - view.bottom + SCROLL_ZONE;
      // The deeper into the zone, the faster.
      const speed =
        up > 0
          ? -Math.min(up, SCROLL_ZONE)
          : Math.min(Math.max(down, 0), SCROLL_ZONE);
      if (speed) scroller.scrollTop += speed / 4;
      frame = requestAnimationFrame(autoScroll);
    }

    function finish(keep: boolean) {
      stop.current!();
      setDrag(null);
      const placed = next.find((i) => i.id === item.id)!;
      if (keep && commit(next)) announce(placed);
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      pointer = { x: e.clientX, y: e.clientY };
      // The first move starts auto-scrolling: a plain click must not scroll.
      if (!frame) frame = requestAnimationFrame(autoScroll);
      update();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) finish(true);
    };
    const onCancel = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) finish(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      finish(false);
    };

    // No text selection while dragging.
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", update, true);
    stop.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", update, true);
      stop.current = null;
    };
    setDrag({ id: item.id, box: from, layout: fitted, rows: startRows });
  }

  function onArrow(event: KeyboardEvent, widget: Widget, mode: Mode) {
    const step = ARROWS[event.key];
    if (!step || !editable) return;
    event.preventDefault();
    const item = fitted.find((i) => i.id === widget.id)!;
    const [dx, dy] = step;
    const target =
      mode === "move"
        ? nudge(fitted, item, dx, dy, columns)
        : {
            ...item,
            ...clampSpan(
              { w: Math.min(item.w + dx, columns - item.x), h: item.h + dy },
              widget,
              columns,
            ),
          };
    const next = settleLayout(fitted, target);
    if (commit(next)) announce(next.find((i) => i.id === item.id)!);
  }

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className="suno-widgets"
      data-dragging={drag ? true : undefined}
      style={{ height: rows ? rows * stepY - gap : 0 }}
    >
      {width > 0 && (
        <>
          {drag && (
            <div
              aria-hidden="true"
              className="suno-widget-slot card-surface"
              style={rect(positions.get(drag.id)!)}
            />
          )}
          {widgets.map((widget) => {
            const item = positions.get(widget.id)!;
            const active = drag?.id === widget.id;
            // While resizing, the content follows the edge, not the cells.
            const box = active ? drag.box : rect(item);
            return (
              <Card
                key={widget.id}
                widget={widget}
                style={box}
                active={active}
                editable={editable}
                width={box.width - PADDING * 2}
                height={box.height - HEADER - PADDING}
                w={item.w}
                h={item.h}
                helpId={helpId}
                moveLabel={system.widgets.move(widget.title)}
                resizeLabel={system.widgets.resize(widget.title)}
                onBegin={(event, mode) => begin(event, widget, mode)}
                onArrow={(event, mode) => onArrow(event, widget, mode)}
              />
            );
          })}
        </>
      )}
      <p id={helpId} hidden>
        {system.widgets.help}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

function Card({
  widget,
  style,
  active,
  editable,
  width,
  height,
  w,
  h,
  helpId,
  moveLabel,
  resizeLabel,
  onBegin,
  onArrow,
}: {
  widget: Widget;
  style: Rect;
  active: boolean;
  editable: boolean;
  width: number;
  height: number;
  w: number;
  h: number;
  helpId: string;
  moveLabel: string;
  resizeLabel: string;
  onBegin: (event: ReactPointerEvent, mode: Mode) => void;
  onArrow: (event: KeyboardEvent, mode: Mode) => void;
}) {
  const titleId = useId();
  const { content } = widget;
  return (
    <section
      aria-labelledby={titleId}
      data-widget={widget.id}
      data-active={active || undefined}
      className="suno-widget card-surface flex flex-col overflow-hidden bg-panel"
      style={style}
    >
      <header
        className={`flex h-9 shrink-0 items-center gap-1.5 px-3 ${editable ? "cursor-grab select-none" : ""}`}
        onPointerDown={(event) => {
          const target = event.target as Element;
          // By the grip anything drags; elsewhere only a mouse, so that a
          // finger can still scroll the page, and controls keep their clicks.
          if (
            !target.closest("[data-grip]") &&
            (event.pointerType !== "mouse" ||
              target.closest("button,a,input,select,textarea,label"))
          )
            return;
          onBegin(event, "move");
        }}
      >
        {editable && (
          <button
            type="button"
            data-grip
            title={moveLabel}
            aria-label={moveLabel}
            aria-describedby={helpId}
            className="-ml-1 grid size-6 shrink-0 cursor-grab touch-none place-items-center rounded text-muted hover:bg-line hover:text-ink"
            onKeyDown={(event) => onArrow(event, "move")}
          >
            <GripVertical size={14} />
          </button>
        )}
        {/* A narrow header has room for the title or the icon. */}
        {width >= 150 && widget.icon}
        <h2
          id={titleId}
          className="mr-auto min-w-0 truncate text-[13px] font-semibold"
        >
          {widget.title}
        </h2>
        {widget.actions}
      </header>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
        {typeof content === "function"
          ? content({ width, height, w, h })
          : content}
      </div>
      {editable && (
        <>
          <div
            aria-hidden="true"
            className="suno-widget-edge"
            data-edge="e"
            onPointerDown={(event) => onBegin(event, "e")}
          />
          <div
            aria-hidden="true"
            className="suno-widget-edge"
            data-edge="s"
            onPointerDown={(event) => onBegin(event, "s")}
          />
          <button
            type="button"
            title={resizeLabel}
            aria-label={resizeLabel}
            aria-describedby={helpId}
            className="suno-widget-corner"
            onPointerDown={(event) => onBegin(event, "se")}
            onKeyDown={(event) => onArrow(event, "se")}
          />
        </>
      )}
    </section>
  );
}
