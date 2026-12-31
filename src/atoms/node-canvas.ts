import { useEffect, useState, type RefObject } from "react";
import { Position, type Node, type NodeHandle } from "@xyflow/react";
import type { NodeKind } from "./node-kinds";

export type Point = { x: number; y: number };
export type Rect = Point & { width: number; height: number };
const WIDTH = 220;
const HEADER = 36;
const ROW = 28;

/** The measured size, or the expected one for nodes not yet on screen. */
export function rectOf(node: Node): Rect {
  return {
    ...node.position,
    width: node.measured?.width ?? node.initialWidth ?? WIDTH,
    height: node.measured?.height ?? node.initialHeight ?? HEADER,
  };
}
export function boundsOf(nodes: Node[]): Rect {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const node of nodes) {
    const { x, y, width, height } = rectOf(node);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + height);
  }
  return nodes.length
    ? { x: left, y: top, width: right - left, height: bottom - top }
    : { x: 0, y: 0, width: 1, height: 1 };
}
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/**
 * React Flow mounts every node whose ports it has not measured, visible or not.
 * Expected sizes and ports spare a large graph that; real ones replace them as
 * soon as the node is shown.
 */
export function expectLayout(node: Node, kind: NodeKind | undefined): Node {
  if (node.handles || !kind) return node;
  const width = kind.width ?? WIDTH;
  const ports = [
    ...kind.outputs.map((port) => ({ id: port.id, out: true })),
    ...kind.inputs.map((port) => ({ id: port.id, out: false })),
  ];
  return {
    ...node,
    initialWidth: width,
    initialHeight: kind.height ?? HEADER + ROW * ports.length + 8,
    handles: ports.map(({ id, out }, i): NodeHandle => ({
      id,
      type: out ? "source" : "target",
      position: out ? Position.Right : Position.Left,
      x: out ? width - 5 : -5,
      y: HEADER + ROW * i + 9,
      width: 10,
      height: 10,
    })),
  };
}

/** Clears the canvas and sizes it for the screen's pixel density. */
export function prepare(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
) {
  const ratio = window.devicePixelRatio || 1;
  const w = Math.round(width * ratio);
  const h = Math.round(height * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
  return { ctx, ratio };
}
/** Canvas does not understand var(), so colours are looked up by hand. */
export function colorReader(element: Element) {
  const style = getComputedStyle(element);
  return (color: string) =>
    color.replace(/var\((--[\w-]+)\)/g, (_, name) =>
      style.getPropertyValue(name).trim(),
    );
}
/** Changes when the theme or accent does: the cue to repaint a canvas. */
export function useThemeVersion(ref: RefObject<Element | null>) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const themed = ref.current?.closest("[data-theme]");
    if (!themed) return;
    const observer = new MutationObserver(() => setVersion((n) => n + 1));
    observer.observe(themed, { attributeFilter: ["data-theme", "style"] });
    return () => observer.disconnect();
  }, [ref]);
  return version;
}
