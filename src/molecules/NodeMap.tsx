import { useLayoutEffect, useMemo, useRef, type PointerEvent } from "react";
import { useReactFlow, useViewportStore, type Node } from "@xyflow/react";
import {
  boundsOf,
  colorReader,
  prepare,
  rectOf,
  useThemeVersion,
} from "../atoms/node-canvas";
import { useLocale } from "../i18n";

const WIDTH = 148;
const HEIGHT = 96;
const GAP = 8;

/** Bird's-eye view. Press or drag to move the canvas there. */
export function NodeMap({ nodes }: { nodes: Node[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const theme = useThemeVersion(ref);
  const flow = useReactFlow();
  const { system } = useLocale();
  const { transform, width, height } = useViewportStore();
  const map = useMemo(() => {
    const bounds = boundsOf(nodes);
    const scale = Math.min(
      (WIDTH - 2 * GAP) / bounds.width,
      (HEIGHT - 2 * GAP) / bounds.height,
    );
    const left = (WIDTH - bounds.width * scale) / 2 - bounds.x * scale;
    const top = (HEIGHT - bounds.height * scale) / 2 - bounds.y * scale;
    const plain = new Path2D();
    const picked = new Path2D();
    for (const node of nodes) {
      const rect = rectOf(node);
      (node.selected ? picked : plain).rect(
        left + rect.x * scale,
        top + rect.y * scale,
        Math.max(1, rect.width * scale),
        Math.max(1, rect.height * scale),
      );
    }
    return { scale, left, top, plain, picked };
  }, [nodes]);

  useLayoutEffect(() => {
    const { ctx, ratio } = prepare(ref.current!, WIDTH, HEIGHT);
    const color = colorReader(ref.current!);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = color("var(--color-ink)");
    ctx.globalAlpha = 0.32;
    ctx.fill(map.plain);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color("var(--color-leaf)");
    ctx.fill(map.picked);
  }, [map, theme]);

  function go(event: PointerEvent<HTMLDivElement>) {
    if (!event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    flow.setCenter(
      (event.clientX - box.left - map.left) / map.scale,
      (event.clientY - box.top - map.top) / map.scale,
      { zoom: flow.getZoom() },
    );
  }
  const [x, y, zoom] = transform;
  return (
    <div
      role="img"
      aria-label={system.nodes.map}
      className="absolute right-3 bottom-3 z-[6] hidden cursor-pointer touch-none overflow-hidden rounded-[14px] bg-panel md:block"
      style={{ width: WIDTH, height: HEIGHT }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        go(event);
      }}
      onPointerMove={go}
    >
      <canvas ref={ref} className="size-full" />
      {/* The shadow dims everything the canvas does not show. */}
      <div
        className="suno-node-map-view"
        style={{
          translate: `${map.left - (x / zoom) * map.scale}px ${map.top - (y / zoom) * map.scale}px`,
          width: Math.max(3, (width / zoom) * map.scale),
          height: Math.max(3, (height / zoom) * map.scale),
        }}
      />
    </div>
  );
}
