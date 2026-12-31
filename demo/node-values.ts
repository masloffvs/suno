import type { Edge, Node } from "@xyflow/react";
import type { PortTypes } from "../src/node-editor";
import { defaults, ditherPixels, palettes } from "../src/atoms/dither";

export const portTypes: PortTypes = {
  image: { label: "Картинка", color: "var(--color-leaf)" },
  number: { label: "Число", color: "#4b8df0" },
  palette: { label: "Палитра", color: "#b264e8" },
};
type Param = { label: string; min: number; max: number; unit: string };
/** Sliders that a number wire can take over: its 0–100% spans min…max. */
export const params: Record<string, Record<string, Param>> = {
  tone: {
    contrast: { label: "Контраст", min: 0, max: 200, unit: "%" },
    brightness: { label: "Яркость", min: -100, max: 100, unit: "%" },
    saturation: { label: "Насыщенность", min: 0, max: 200, unit: "%" },
  },
  raster: {
    cell: { label: "Ячейка", min: 1, max: 16, unit: " px" },
    strength: { label: "Сила", min: 0, max: 300, unit: "%" },
  },
  mix: { amount: { label: "Доля Б", min: 0, max: 100, unit: "%" } },
};
export const blends: Record<string, GlobalCompositeOperation> = {
  Обычный: "source-over",
  Умножение: "multiply",
  Экран: "screen",
  Перекрытие: "overlay",
};

export type PaletteName = keyof typeof palettes;
export type Value =
  HTMLCanvasElement | HTMLImageElement | number | PaletteName | undefined;
export type Result = {
  data: Node["data"];
  /** Values that came by wire, by input port. */
  wired: Record<string, Value>;
  /** Wired values, sliders and selects put together. */
  resolved: Record<string, any>;
  output: Value;
};

const SIZE = 720;
/** Nodes showing the same picture share its pixels. */
const scaled = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();
function blank(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [
    canvas,
    canvas.getContext("2d", { willReadFrequently: true })!,
  ] as const;
}

const compute: Record<string, (input: Record<string, any>) => Value> = {
  image({ file, size = SIZE }) {
    if (!file) return;
    if (!scaled.has(file)) scaled.set(file, new Map());
    const ready = scaled.get(file)!.get(size);
    if (ready) return ready;
    const scale = size / Math.max(file.naturalWidth, file.naturalHeight);
    const [canvas, ctx] = blank(
      Math.max(1, Math.round(file.naturalWidth * scale)),
      Math.max(1, Math.round(file.naturalHeight * scale)),
    );
    ctx.drawImage(file, 0, 0, canvas.width, canvas.height);
    scaled.get(file)!.set(size, canvas);
    return canvas;
  },
  palette: ({ palette }) => palette,
  number: ({ value }) => value,
  tone({ image, contrast, brightness, saturation }) {
    if (!image) return;
    const [canvas, ctx] = blank(image.width, image.height);
    ctx.drawImage(image, 0, 0);
    // By hand: ctx.filter is missing in older Safari.
    const frame = ctx.getImageData(0, 0, image.width, image.height);
    const p = frame.data;
    const gain = contrast / 100;
    const shift = 128 + brightness * 1.28 - 128 * gain;
    const chroma = saturation / 100;
    for (let i = 0; i < p.length; i += 4) {
      const grey = p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722;
      for (let c = i; c < i + 3; c++)
        p[c] = (grey + (p[c] - grey) * chroma) * gain + shift;
    }
    ctx.putImageData(frame, 0, 0);
    return canvas;
  },
  raster({ image, palette, cell, strength, pattern }) {
    if (!image) return;
    const [small, pixels] = blank(
      Math.max(1, Math.round(image.width / cell)),
      Math.max(1, Math.round(image.height / cell)),
    );
    pixels.drawImage(image, 0, 0, small.width, small.height);
    ditherPixels(pixels, small.width, small.height, {
      ...defaults,
      palette,
      strength,
      pattern,
    });
    const [canvas, ctx] = blank(image.width, image.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    return canvas;
  },
  mix({ a, b, amount, blend }) {
    if (!a || !b) return a ?? b;
    const [canvas, ctx] = blank(a.width, a.height);
    ctx.drawImage(a, 0, 0);
    ctx.globalAlpha = amount / 100;
    ctx.globalCompositeOperation = blends[blend];
    const scale = Math.max(a.width / b.width, a.height / b.height);
    const w = b.width * scale;
    const h = b.height * scale;
    ctx.drawImage(b, (a.width - w) / 2, (a.height - h) / 2, w, h);
    return canvas;
  },
  result: ({ image }) => image,
};

const same = (a: Record<string, Value>, b: Record<string, Value>) =>
  Object.keys({ ...a, ...b }).every((key) => a[key] === b[key]);

type Files = Record<string, HTMLImageElement | undefined>;
/** A slice of work per frame, small enough to keep the canvas smooth. */
const BUDGET_MS = 6;

/**
 * Runs the graph in slices, recomputing only what changed. Each node on screen
 * subscribes to its own result, so one change does not redraw the others.
 */
export class Results {
  private results = new Map<string, Result>();
  private listeners = new Map<string, Set<() => void>>();
  private nodes = new Map<string, Node>();
  private edges: Edge[] = [];
  private files: Files = {};
  /** Sources first, so that inputs are ready when a node's turn comes. */
  private order: string[] = [];
  private inputs = new Map<string, Edge[]>();
  private outputs = new Map<string, string[]>();
  /** Nodes whose own data or incoming values have changed. */
  private dirty = new Set<string>();
  private next = 0;
  private frame = 0;

  get = (id: string) => this.results.get(id);
  subscribe = (id: string, listener: () => void) => {
    if (!this.listeners.has(id)) this.listeners.set(id, new Set());
    const own = this.listeners.get(id)!.add(listener);
    return () => {
      own.delete(listener);
      if (!own.size) this.listeners.delete(id);
    };
  };

  run(nodes: Node[], edges: Edge[], files: Files) {
    const old = this.nodes;
    const rewired = edges !== this.edges || nodes.length !== old.size;
    this.nodes = new Map(nodes.map((node) => [node.id, node]));
    for (const { id, type, data } of nodes) {
      const fresh = type === "image" && files !== this.files;
      if (fresh || data !== old.get(id)?.data) this.dirty.add(id);
    }
    this.files = files;
    if (rewired || nodes.some(({ id }) => !old.has(id))) this.rewire(edges);
    if (!this.dirty.size) return;
    this.next = 0;
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.step);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    // Lets the next run start over, e.g. when an effect is run twice.
    this.nodes = new Map();
  }

  private rewire(edges: Edge[]) {
    const before = this.inputs;
    this.edges = edges;
    this.inputs = new Map();
    this.outputs = new Map();
    const push = <T>(lists: Map<string, T[]>, key: string, item: T) => {
      if (lists.has(key)) lists.get(key)!.push(item);
      else lists.set(key, [item]);
    };
    for (const edge of edges) {
      if (!this.nodes.has(edge.source) || !this.nodes.has(edge.target))
        continue;
      push(this.inputs, edge.target, edge);
      push(this.outputs, edge.source, edge.target);
    }
    const waiting = new Map<string, number>();
    this.order = [];
    for (const id of this.nodes.keys()) {
      const now = this.inputs.get(id) ?? [];
      const was = before.get(id) ?? [];
      if (now.length !== was.length || now.some((edge, i) => edge !== was[i]))
        this.dirty.add(id);
      if (now.length) waiting.set(id, now.length);
      else this.order.push(id);
    }
    for (let i = 0; i < this.order.length; i++)
      for (const id of this.outputs.get(this.order[i]) ?? []) {
        const left = waiting.get(id)! - 1;
        waiting.set(id, left);
        if (!left) this.order.push(id);
      }
    for (const id of this.results.keys())
      if (!this.nodes.has(id)) this.results.delete(id);
  }

  private step = () => {
    const deadline = performance.now() + BUDGET_MS;
    while (this.dirty.size && this.next < this.order.length) {
      const id = this.order[this.next];
      if (this.dirty.has(id)) {
        if (performance.now() > deadline) {
          this.frame = requestAnimationFrame(this.step);
          return;
        }
        this.dirty.delete(id);
        this.evaluate(this.nodes.get(id)!);
      }
      this.next++;
    }
    this.dirty.clear();
  };

  private evaluate({ id, type, data }: Node) {
    const wired: Record<string, Value> = {};
    if (type === "image") wired.file = this.files[data.source as string];
    for (const edge of this.inputs.get(id) ?? [])
      wired[edge.targetHandle!] = this.results.get(edge.source)?.output;
    const old = this.results.get(id);
    if (old && old.data === data && same(old.wired, wired)) return;
    const resolved: Record<string, any> = { ...data };
    for (const [key, value] of Object.entries(wired)) {
      const range = params[type!]?.[key];
      if (value === undefined) continue;
      resolved[key] =
        range && typeof value === "number"
          ? Math.round(range.min + ((range.max - range.min) * value) / 100)
          : value;
    }
    const output = compute[type!](resolved);
    this.results.set(id, { data, wired, resolved, output });
    if (output !== old?.output)
      for (const target of this.outputs.get(id) ?? []) this.dirty.add(target);
    this.listeners.get(id)?.forEach((listener) => listener());
  }
}
