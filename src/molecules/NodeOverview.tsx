import { useLayoutEffect, useMemo, useRef } from "react";
import { useViewportStore, type Edge, type Node } from "@xyflow/react";
import {
  colorReader,
  overlaps,
  prepare,
  rectOf,
  useThemeVersion,
  type Rect,
} from "../atoms/node-canvas";
import { useEditor, type NodeKind } from "../atoms/node-kinds";

const TITLE = 26;
const MIN_TITLE = 6;
/** Below this zoom corners, curves and marks are finer than a pixel. */
const COARSE = 0.12;

/** The whole graph as a few paths, in canvas coordinates. */
function buildScene(
  nodes: Node[],
  edges: Edge[],
  kinds: NodeKind[],
  coarse: boolean,
) {
  const kindOf = new Map(kinds.map((kind) => [kind.type, kind]));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const cards = new Path2D();
  /** Plain rectangles: far cheaper to fill one by one than as a path. */
  const boxes: Rect[] = [];
  const picked = new Path2D();
  const wires = new Map<string, Path2D>();
  const marks = new Map<string, Path2D>();
  const layer = (layers: Map<string, Path2D>, type: string) => {
    if (!layers.has(type)) layers.set(type, new Path2D());
    return layers.get(type)!;
  };
  for (const node of nodes) {
    const box = rectOf(node);
    const { x, y, width, height } = box;
    const card = node.selected ? picked : cards;
    if (coarse) {
      if (node.selected) picked.rect(x, y, width, height);
      else boxes.push(box);
      continue;
    }
    card.roundRect(x, y, width, height, 18);
    const kind = kindOf.get(node.type!);
    const type = (kind?.outputs[0] ?? kind?.inputs[0])?.type;
    if (type) layer(marks, type).roundRect(x + 14, y + 14, width - 28, 8, 4);
  }
  for (const edge of edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) continue;
    const from = source.handles?.find(
      (port) => port.type === "source" && port.id === edge.sourceHandle,
    );
    const to = target.handles?.find(
      (port) => port.type === "target" && port.id === edge.targetHandle,
    );
    const type = kindOf
      .get(source.type!)
      ?.outputs.find((port) => port.id === edge.sourceHandle)?.type;
    if (!from || !to || !type) continue;
    const x1 = source.position.x + from.x + (from.width ?? 0);
    const y1 = source.position.y + from.y + (from.height ?? 0) / 2;
    const x2 = target.position.x + to.x;
    const y2 = target.position.y + to.y + (to.height ?? 0) / 2;
    const bend = Math.max(40, Math.abs(x2 - x1) / 2);
    const path = layer(wires, type);
    path.moveTo(x1, y1);
    if (coarse) path.lineTo(x2, y2);
    else path.bezierCurveTo(x1 + bend, y1, x2 - bend, y2, x2, y2);
  }
  return { cards, boxes, picked, wires, marks, kindOf };
}

/**
 * Draws a large graph on one canvas while it is too small to read. Thousands of
 * nodes cost a frame this way; as elements they cost seconds.
 */
export function NodeOverview({
  nodes,
  edges,
  marquee,
}: {
  nodes: Node[];
  edges: Edge[];
  /** Selection frame in canvas coordinates. */
  marquee: Rect | null;
}) {
  const { kinds, portTypes } = useEditor();
  const ref = useRef<HTMLCanvasElement>(null);
  const theme = useThemeVersion(ref);
  const { transform, width, height } = useViewportStore();
  const coarse = transform[2] < COARSE;
  const scene = useMemo(
    () => buildScene(nodes, edges, kinds, coarse),
    [nodes, edges, kinds, coarse],
  );
  useLayoutEffect(() => {
    const [x, y, zoom] = transform;
    const { ctx, ratio } = prepare(ref.current!, width, height);
    const color = colorReader(ref.current!);
    const scale = zoom * ratio;
    ctx.setTransform(scale, 0, 0, scale, x * ratio, y * ratio);
    const pixel = 1 / zoom;
    const view = {
      x: -x * pixel,
      y: -y * pixel,
      width: width * pixel,
      height: height * pixel,
    };

    ctx.lineWidth = Math.max(2, pixel);
    for (const [type, path] of scene.wires) {
      ctx.strokeStyle = color(portTypes[type].color);
      ctx.stroke(path);
    }
    ctx.fillStyle = color("var(--color-panel)");
    ctx.fill(scene.cards);
    ctx.fill(scene.picked);
    ctx.fillStyle = ctx.strokeStyle = color("var(--color-ink)");
    ctx.lineWidth = pixel;
    ctx.globalAlpha = 0.16;
    ctx.stroke(scene.cards);
    ctx.globalAlpha = 0.24;
    for (const box of scene.boxes)
      if (overlaps(box, view))
        ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.globalAlpha = 1;
    for (const [type, path] of scene.marks) {
      ctx.fillStyle = color(portTypes[type].color);
      ctx.fill(path);
    }
    ctx.strokeStyle = color("var(--color-leaf)");
    ctx.lineWidth = 2 * pixel;
    ctx.stroke(scene.picked);

    if (TITLE * zoom >= MIN_TITLE) {
      ctx.fillStyle = color("var(--color-ink)");
      ctx.font = `600 ${TITLE}px ${getComputedStyle(ref.current!).fontFamily}`;
      for (const node of nodes) {
        const card = rectOf(node);
        const title = scene.kindOf.get(node.type!)?.title;
        if (title && overlaps(card, view))
          ctx.fillText(title, card.x + 14, card.y + 54, card.width - 28);
      }
    }
    if (marquee) {
      ctx.strokeStyle = ctx.fillStyle = color("var(--color-leaf)");
      ctx.lineWidth = pixel;
      const { x, y, width, height } = marquee;
      ctx.strokeRect(x, y, width, height);
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x, y, width, height);
    }
  }, [scene, nodes, portTypes, transform, width, height, theme, marquee]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] size-full"
    />
  );
}
