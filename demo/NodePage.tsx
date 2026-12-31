import { useEffect, useMemo, useState } from "react";
import {
  NodeEditor,
  useNodeGraph,
  type Graph,
  type NodeGraph,
} from "../src/node-editor";
import { useImage } from "./ImageProvider";
import landscape from "./landscape.svg" with { type: "file" };
import { kinds, ResultsContext } from "./node-kinds";
import { portTypes, Results } from "./node-values";

/** One working pipeline of six nodes; `id` keeps copies apart. */
function pipeline(id: string, x: number, y: number, size?: number): Graph {
  const node = (type: string, dx: number, dy: number, data = {}) => ({
    id: type + id,
    type,
    position: { x: x + dx, y: y + dy },
    data: { ...kinds.find((kind) => kind.type === type)!.data, ...data },
  });
  const wire = (source: string, target: string, targetHandle: string) => ({
    id: `${source}-${target}-${targetHandle}${id}`,
    source: source + id,
    sourceHandle: "out",
    target: target + id,
    targetHandle,
  });
  return {
    nodes: [
      node("image", 0, 0, { size }),
      node("palette", 40, 260),
      node("number", 300, 480, { value: 70 }),
      node("raster", 280, 200),
      node("mix", 560, 0),
      node("result", 835, 40),
    ],
    edges: [
      wire("image", "raster", "image"),
      wire("palette", "raster", "palette"),
      wire("image", "mix", "a"),
      wire("raster", "mix", "b"),
      wire("number", "mix", "amount"),
      wire("mix", "result", "image"),
    ],
  };
}
function createGraph(count: number): Graph {
  if (count <= 6) return pipeline("", 0, 0);
  const total = Math.ceil(count / 6);
  const columns = Math.ceil(Math.sqrt(total / 1.6));
  // Small pictures: hundreds of full-size ones would eat gigabytes.
  const parts = Array.from({ length: total }, (_, i) =>
    pipeline("-" + i, (i % columns) * 1240, Math.floor(i / columns) * 700, 240),
  );
  return {
    nodes: parts.flatMap((part) => part.nodes),
    edges: parts.flatMap((part) => part.edges),
  };
}
/** Lives outside the page so that leaving it does not lose the work. */
const saved = new Map<number, Graph>();
function load(count: number) {
  if (!saved.has(count)) saved.set(count, createGraph(count));
  return saved.get(count)!;
}

function useFile(src: string) {
  const [file, setFile] = useState<HTMLImageElement>();
  useEffect(() => {
    setFile(undefined);
    if (!src) return;
    const image = new Image();
    image.onload = () => setFile(image);
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src]);
  return file;
}
function useResults({ nodes, edges }: NodeGraph) {
  const own = useFile(useImage().url);
  const sample = useFile(landscape);
  const [results] = useState(() => new Results());
  const files = useMemo(() => ({ own, landscape: sample }), [own, sample]);
  useEffect(() => {
    results.run(nodes, edges, files);
  }, [results, nodes, edges, files]);
  useEffect(() => () => results.stop(), [results]);
  return results;
}

export default function NodePage({ count }: { count: number }) {
  const graph = useNodeGraph(load(count), kinds);
  const { nodes, edges } = graph;
  useEffect(() => {
    saved.set(count, { nodes, edges });
  }, [count, nodes, edges]);
  return (
    <ResultsContext value={useResults(graph)}>
      <NodeEditor
        label="Редактор узлов"
        graph={graph}
        kinds={kinds}
        portTypes={portTypes}
      />
    </ResultsContext>
  );
}
