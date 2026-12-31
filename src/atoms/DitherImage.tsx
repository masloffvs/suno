import { useEffect, useRef, useState } from "react";
import { goldRenderer } from "./gold";

import { defaults, ditherPixels, type DitherSettings } from "./dither";
import { useLocale } from "../i18n";
export function DitherImage({
  src,
  alt,
  settings = defaults,
  cell = settings.cell,
}: {
  src: string;
  alt: string;
  cell?: number;
  settings?: DitherSettings;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { system } = useLocale();
  const [failed, setFailed] = useState<string>();
  const state = useRef({ settings, cell });
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    state.current = { settings, cell };
    redraw.current?.();
  }, [settings, cell]);
  useEffect(() => {
    const node = host.current!;
    const output = document.createElement("canvas"),
      source = document.createElement("canvas");
    source.width = 0;
    const gpu = goldRenderer(output);
    const canvas = gpu ? output : source;
    canvas.style.cssText = "width:100%;height:100%;image-rendering:pixelated";
    const ctx = source.getContext("2d", { willReadFrequently: !gpu })!;
    const img = new Image();
    function draw() {
      const { settings, cell } = state.current;
      const w = Math.round(node.clientWidth / Math.max(1, cell)),
        h = Math.round(node.clientHeight / Math.max(1, cell));
      if (!w || !h || !img.naturalWidth) return;
      if (source.width !== w || source.height !== h || !gpu) {
        source.width = w;
        source.height = h;
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const iw = img.naturalWidth * scale,
          ih = img.naturalHeight * scale;
        ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      }
      if (gpu) {
        if (output.width !== w || output.height !== h) {
          output.width = w;
          output.height = h;
        }
        gpu.draw(source, settings);
      } else ditherPixels(ctx, w, h, settings);
      if (node.firstChild !== canvas) node.replaceChildren(canvas);
    }
    let frame = 0;
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }
    redraw.current = schedule;
    const observer = new ResizeObserver(schedule);
    img.crossOrigin = "anonymous";
    img.onload = () => {
      draw();
      observer.observe(node);
    };
    img.onerror = () => {
      setFailed(src);
    };
    img.src = src;
    return () => {
      redraw.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      img.onload = img.onerror = null;
      gpu?.dispose();
      node.replaceChildren();
    };
  }, [src]);
  if (failed === src)
    return (
      <div key="failed" className="absolute inset-0 text-xs">
        {system.image.failed}
      </div>
    );
  return (
    <div
      key="image"
      ref={host}
      role="img"
      aria-label={alt}
      className="absolute inset-0 text-xs"
    />
  );
}
