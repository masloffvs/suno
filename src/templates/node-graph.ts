import { useMemo, useReducer } from "react";
import type {
  Connection,
  Edge,
  EdgeChangeset,
  Node,
  NodeChangeset,
  NodeHandle,
} from "@xyflow/react";
import { expectLayout } from "../atoms/node-canvas";
import { findPort, type NodeData, type NodeKind } from "../atoms/node-kinds";

export type Graph = { nodes: Node[]; edges: Edge[] };
type State = Graph & {
  past: Graph[];
  future: Graph[];
  /** Consecutive edits with one tag, such as a slider drag, undo as one. */
  tag?: string;
  at: number;
};
type Action =
  | {
      type: "nodes";
      changes: NodeChangeset;
      /** Ports of the nodes that have just been measured. */
      handles: Map<string, NodeHandle[]>;
      /** A fresh selection: nodes outside of this set are not part of it. */
      within?: Set<string>;
    }
  | { type: "edges"; changes: EdgeChangeset }
  | { type: "edit"; edit: (graph: Graph) => Graph; tag?: string; at: number }
  | { type: "select"; ids?: Set<string>; add: boolean }
  | { type: "move"; dx: number; dy: number }
  | { type: "undo" }
  | { type: "redo" };

const LIMIT = 100;
const COALESCE_MS = 800;
const snapshot = ({ nodes, edges }: Graph): Graph => ({ nodes, edges });

/** Old snapshots may predate measuring; unmeasured nodes would blink. */
function restore(target: Graph, current: Graph): Graph {
  const now = new Map(current.nodes.map((node) => [node.id, node]));
  return {
    edges: target.edges,
    nodes: target.nodes.map((node) => ({
      ...node,
      dragging: false,
      measured: now.get(node.id)?.measured ?? node.measured,
      handles: now.get(node.id)?.handles ?? node.handles,
    })),
  };
}

/**
 * React Flow is only given the nodes near the screen. What it does to the
 * selection has to reach the selected nodes it does not know about.
 */
function applyToAll(
  nodes: Node[],
  { changes, handles, within }: Extract<Action, { type: "nodes" }>,
) {
  const old = new Map(nodes.map((node) => [node.id, node]));
  const moved = new Map(
    changes.getByType("position").map((change) => [change.id, change.position]),
  );
  let shift: { x: number; y: number } | undefined;
  for (const [id, to] of moved) {
    const node = old.get(id);
    if (!to || !node?.selected) continue;
    shift = { x: to.x - node.position.x, y: to.y - node.position.y };
    break;
  }
  return changes.applyTo(nodes).map((node) => {
    const ports = handles.get(node.id);
    if (ports) return { ...node, handles: ports };
    if (!node.selected) return node;
    if (within && !within.has(node.id)) return { ...node, selected: false };
    if (!shift || moved.has(node.id)) return node;
    const { x, y } = node.position;
    return { ...node, position: { x: x + shift.x, y: y + shift.y } };
  });
}

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "nodes":
      return { ...state, nodes: applyToAll(state.nodes, action) };
    case "edges":
      return { ...state, edges: action.changes.applyTo(state.edges) };
    case "select": {
      const { ids, add } = action;
      const pick = <Item extends Node | Edge>(item: Item, hit: boolean) => {
        const selected = hit || (add && !!item.selected);
        return selected === !!item.selected ? item : { ...item, selected };
      };
      return {
        ...state,
        nodes: state.nodes.map((node) => pick(node, !ids || ids.has(node.id))),
        edges: state.edges.map((edge) => pick(edge, false)),
      };
    }
    case "move":
      return {
        ...state,
        nodes: state.nodes.map((node) =>
          node.selected
            ? {
                ...node,
                position: {
                  x: node.position.x + action.dx,
                  y: node.position.y + action.dy,
                },
              }
            : node,
        ),
      };
    case "edit": {
      const next = action.edit(snapshot(state));
      const same =
        action.tag !== undefined &&
        action.tag === state.tag &&
        action.at - state.at < COALESCE_MS;
      return {
        ...next,
        past: same
          ? state.past
          : [...state.past.slice(1 - LIMIT), snapshot(state)],
        future: [],
        tag: action.tag,
        at: action.at,
      };
    }
    case "undo": {
      const target = state.past.at(-1);
      if (!target) return state;
      return {
        ...restore(target, state),
        past: state.past.slice(0, -1),
        future: [snapshot(state), ...state.future],
        at: 0,
      };
    }
    case "redo": {
      const [target, ...future] = state.future;
      if (!target) return state;
      return {
        ...restore(target, state),
        past: [...state.past, snapshot(state)],
        future,
        at: 0,
      };
    }
  }
}

let count = 0;
const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${++count}`;

const toEdge = (wire: Connection): Edge => ({
  ...wire,
  id: newId("wire"),
});

/** An input holds one wire, so a new one replaces the old. */
function plug(edges: Edge[], wire: Connection) {
  return [
    ...edges.filter(
      (edge) =>
        edge.target !== wire.target || edge.targetHandle !== wire.targetHandle,
    ),
    toEdge(wire),
  ];
}

/** Derives a lookup once per array; arrays in the graph are never mutated. */
function indexed<Item extends object, Index>(build: (items: Item[]) => Index) {
  const cache = new WeakMap<Item[], Index>();
  return (items: Item[]) => {
    if (!cache.has(items)) cache.set(items, build(items));
    return cache.get(items)!;
  };
}
const typesById = indexed(
  (nodes: Node[]) => new Map(nodes.map((node) => [node.id, node.type])),
);
const targetsById = indexed((edges: Edge[]) => {
  const targets = new Map<string, string[]>();
  for (const { source, target } of edges)
    if (targets.has(source)) targets.get(source)!.push(target);
    else targets.set(source, [target]);
  return targets;
});

/** Same port type on both ends, and no loops. */
export function canConnect(
  { nodes, edges }: Graph,
  kinds: NodeKind[],
  wire: Connection | Edge,
) {
  const type = (id: string) => typesById(nodes).get(id);
  const from = findPort(kinds, type(wire.source), "output", wire.sourceHandle);
  const to = findPort(kinds, type(wire.target), "input", wire.targetHandle);
  if (!from || !to || from.type !== to.type) return false;
  const queue = [wire.target];
  const seen = new Set<string>();
  while (queue.length) {
    const id = queue.pop()!;
    if (id === wire.source) return false;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(targetsById(edges).get(id) ?? []));
  }
  return true;
}

/** Nodes, wires and undo history. Pass the result to <NodeEditor>. */
export function useNodeGraph(initial: Graph, kinds: NodeKind[]) {
  const [state, dispatch] = useReducer(reduce, initial, (graph) => ({
    edges: graph.edges,
    nodes: graph.nodes.map((node) =>
      expectLayout(
        node,
        kinds.find((kind) => kind.type === node.type),
      ),
    ),
    past: [],
    future: [],
    at: 0,
  }));
  const actions = useMemo(() => {
    const edit = (change: (graph: Graph) => Graph, tag?: string) =>
      dispatch({ type: "edit", edit: change, tag, at: Date.now() });
    return {
      onNodesChange: (
        changes: NodeChangeset,
        handles: Map<string, NodeHandle[]>,
        within?: Set<string>,
      ) => dispatch({ type: "nodes", changes, handles, within }),
      onEdgesChange: (changes: EdgeChangeset) =>
        dispatch({ type: "edges", changes }),
      undo: () => dispatch({ type: "undo" }),
      redo: () => dispatch({ type: "redo" }),
      /** Remember the current state before a continuous change such as a drag. */
      record: (tag?: string) => edit((graph) => graph, tag),
      update: (id: string, patch: NodeData) =>
        edit(
          ({ nodes, edges }) => ({
            edges,
            nodes: nodes.map((node) =>
              node.id === id
                ? { ...node, data: { ...node.data, ...patch } }
                : node,
            ),
          }),
          id + ":" + Object.keys(patch),
        ),
      connect: (wire: Connection) =>
        edit(({ nodes, edges }) => ({ nodes, edges: plug(edges, wire) })),
      reconnect: (old: Edge, wire: Connection) =>
        edit(({ nodes, edges }) => ({
          nodes,
          edges: plug(
            edges.filter((edge) => edge.id !== old.id),
            wire,
          ),
        })),
      disconnect: (id: string) =>
        edit(({ nodes, edges }) => ({
          nodes,
          edges: edges.filter((edge) => edge.id !== id),
        })),
      /** `wire` receives the new id and may connect the node at once. */
      add: (
        kind: NodeKind,
        position: { x: number; y: number },
        wire?: (id: string) => Connection | undefined,
      ) => {
        const id = newId(kind.type);
        const link = wire?.(id);
        edit(({ nodes, edges }) => ({
          nodes: [
            ...nodes.map((node) => ({ ...node, selected: false })),
            expectLayout(
              {
                id,
                type: kind.type,
                position,
                data: kind.data,
                selected: true,
              },
              kind,
            ),
          ],
          edges: link ? plug(edges, link) : edges,
        }));
      },
      remove: (id: string) =>
        edit(({ nodes, edges }) => ({
          nodes: nodes.filter((node) => node.id !== id),
          edges: edges.filter(
            (edge) => edge.source !== id && edge.target !== id,
          ),
        })),
      removeSelected: () =>
        edit(({ nodes, edges }) => {
          const gone = new Set(
            nodes.filter((node) => node.selected).map((node) => node.id),
          );
          return {
            nodes: nodes.filter((node) => !gone.has(node.id)),
            edges: edges.filter(
              (edge) =>
                !edge.selected &&
                !gone.has(edge.source) &&
                !gone.has(edge.target),
            ),
          };
        }),
      duplicateSelected: () => {
        const ids = new Map<string, string>();
        const copyId = (id: string) => {
          if (!ids.has(id)) ids.set(id, newId("copy"));
          return ids.get(id)!;
        };
        edit(({ nodes, edges }) => {
          const chosen = nodes.filter((node) => node.selected);
          const inside = new Set(chosen.map((node) => node.id));
          return {
            nodes: [
              ...nodes.map((node) => ({ ...node, selected: false })),
              ...chosen.map((node) => ({
                ...node,
                id: copyId(node.id),
                position: { x: node.position.x + 32, y: node.position.y + 32 },
              })),
            ],
            edges: [
              ...edges,
              ...edges
                .filter(
                  (edge) => inside.has(edge.source) && inside.has(edge.target),
                )
                .map((edge) => ({
                  ...edge,
                  id: copyId(edge.id),
                  source: copyId(edge.source),
                  target: copyId(edge.target),
                })),
            ],
          };
        });
      },
      selectAll: () => dispatch({ type: "select", add: false }),
      select: (ids: string[], add = false) =>
        dispatch({ type: "select", ids: new Set(ids), add }),
      /** Call `record` first: a drag is one step to undo, not hundreds. */
      moveSelected: (dx: number, dy: number) =>
        dispatch({ type: "move", dx, dy }),
    };
  }, []);
  const { nodes, edges, past, future } = state;
  return useMemo(
    () => ({
      nodes,
      edges,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      ...actions,
    }),
    [nodes, edges, past, future, actions],
  );
}
export type NodeGraph = ReturnType<typeof useNodeGraph>;
