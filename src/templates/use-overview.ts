import {
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { useReactFlow, type Node } from "@xyflow/react";
import { overlaps, rectOf, type Point, type Rect } from "../atoms/node-canvas";
import type { NodeGraph } from "./node-graph";

const DRAG_START = 3;
/** The topmost node under a point; later nodes lie above earlier ones. */
function nodeAt(nodes: Node[], { x, y }: Point) {
  return nodes.findLast((node) =>
    overlaps(rectOf(node), { x, y, width: 0.001, height: 0.001 }),
  );
}
const between = (a: Point, b: Point): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
});

/**
 * Selecting and moving nodes while <NodeOverview> stands in for them. Presses on
 * the empty canvas go through to React Flow, which pans.
 */
export function useOverview(graph: NodeGraph, active: boolean) {
  const flow = useReactFlow();
  const press = useRef<{ start: Point; last: Point; mode: string } | null>(
    null,
  );
  /** The click that ends a press on a node is not a click on the canvas. */
  const handled = useRef(false);
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const place = (event: { clientX: number; clientY: number }) =>
    flow.screenToFlowPosition(
      { x: event.clientX, y: event.clientY },
      { snapToGrid: false },
    );
  const keep = (event: MouseEvent | TouchEvent) => {
    if (press.current) event.stopPropagation();
  };
  return {
    marquee,
    find: (event: { clientX: number; clientY: number }) =>
      active ? nodeAt(graph.nodes, place(event)) : undefined,
    clearSelection: () => {
      if (!handled.current) graph.select([]);
    },
    onPointerDownCapture: (event: PointerEvent<HTMLElement>) => {
      handled.current = false;
      const pane = (event.target as Element).closest(".react-flow__pane");
      if (!active || !pane || event.button !== 0) return;
      const at = place(event);
      const node = nodeAt(graph.nodes, at);
      if (!node && !event.shiftKey) return;
      const add = event.shiftKey || event.ctrlKey || event.metaKey;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      handled.current = true;
      press.current = { start: at, last: at, mode: node ? "press" : "marquee" };
      if (node && !node.selected) graph.select([node.id], add);
    },
    // d3-zoom listens to these two, and must not pan along.
    onMouseDownCapture: keep,
    onTouchStartCapture: keep,
    onPointerMove: (event: PointerEvent) => {
      const state = press.current;
      if (!state) return;
      const at = place(event);
      if (state.mode === "marquee") {
        setMarquee(between(state.start, at));
        return;
      }
      const dx = at.x - state.last.x;
      const dy = at.y - state.last.y;
      if (state.mode === "press") {
        if (Math.hypot(dx, dy) * flow.getZoom() < DRAG_START) return;
        state.mode = "move";
        graph.record();
      }
      state.last = at;
      graph.moveSelected(dx, dy);
    },
    onPointerUp: (event: PointerEvent) => {
      const state = press.current;
      press.current = null;
      if (state?.mode !== "marquee") return;
      const frame = between(state.start, place(event));
      setMarquee(null);
      graph.select(
        graph.nodes
          .filter((node) => overlaps(rectOf(node), frame))
          .map((node) => node.id),
      );
    },
    onPointerCancel: () => {
      press.current = null;
      setMarquee(null);
    },
  };
}
