import { useMemo } from "react";
import { useViewportStore, type Edge, type Node } from "@xyflow/react";
import { overlaps, rectOf } from "../atoms/node-canvas";

/** The screen plus a margin, in steps, so that panning rarely changes it. */
function useArea() {
  const key = useViewportStore(({ transform: [x, y, zoom], width, height }) => {
    const step =
      2 ** Math.ceil(Math.log2(Math.max(width, height, 1) / zoom)) / 4;
    return [
      Math.floor(-x / zoom / step) - 1,
      Math.floor(-y / zoom / step) - 1,
      Math.ceil((width - x) / zoom / step) + 1,
      Math.ceil((height - y) / zoom / step) + 1,
      step,
    ].join();
  });
  return useMemo(() => {
    const [left, top, right, bottom, step] = key.split(",").map(Number);
    return {
      x: left * step,
      y: top * step,
      width: (right - left) * step,
      height: (bottom - top) * step,
    };
  }, [key]);
}

/**
 * The part of a large graph React Flow has to know about: it walks through all
 * it is given several times a frame.
 */
export function useWindow(
  nodes: Node[],
  edges: Edge[],
  active: boolean,
  /** Node a wire is being pulled from. */
  held: string,
) {
  const area = useArea();
  return useMemo(() => {
    if (!active) return { nodes, edges };
    const rects = new Map(nodes.map((node) => [node.id, rectOf(node)]));
    const shown = new Set([held]);
    for (const node of nodes)
      if (overlaps(rects.get(node.id)!, area)) shown.add(node.id);
    const wires = edges.filter((edge) => {
      const a = rects.get(edge.source);
      const b = rects.get(edge.target);
      if (!a || !b) return false;
      const x = Math.min(a.x, b.x);
      const y = Math.min(a.y, b.y);
      const width = Math.max(a.x + a.width, b.x + b.width) - x;
      const height = Math.max(a.y + a.height, b.y + b.height) - y;
      return edge.selected || overlaps({ x, y, width, height }, area);
    });
    for (const { source, target } of wires) shown.add(source).add(target);
    return { nodes: nodes.filter((node) => shown.has(node.id)), edges: wires };
  }, [nodes, edges, active, held, area]);
}
