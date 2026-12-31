import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  Background,
  EdgeToolbar,
  getBezierPath,
  getViewportForBounds,
  ReactFlow,
  ReactFlowProvider,
  useConnection,
  useNodesStore,
  useReactFlow,
  useViewportStore,
  type AriaLabelConfig,
  type Connection,
  type ConnectionLineComponentProps,
  type EdgeProps,
  type NodeHandle,
  type NodeProps,
} from "@xyflow/react";
import { X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import {
  EditorContext,
  findPort,
  KindContext,
  PulledContext,
  useEditor,
  type NodeKind,
  type PortSide,
  type PortTypes,
} from "../atoms/node-kinds";
import { boundsOf, type Point } from "../atoms/node-canvas";
import { NodeWire } from "../atoms/NodeWire";
import { CanvasToolbar } from "../molecules/CanvasToolbar";
import { NodeCard } from "../molecules/NodeCard";
import { NodeMap } from "../molecules/NodeMap";
import { NodeOverview } from "../molecules/NodeOverview";
import { NodePalette } from "../molecules/NodePalette";
import { canConnect, type NodeGraph } from "./node-graph";
import { useOverview } from "./use-overview";
import { useWindow } from "./use-window";
import { useLocale, type Locale } from "../i18n";

/** A graph larger than this keeps only what is on screen in the page. */
const CROWD = 200;
/** Below this zoom a large graph is drawn, not rendered. */
const READABLE = 0.4;
const SETTLE_MS = 140;
const MIN_ZOOM = 0.01;

const labelsOf = ({
  system: { nodes },
  number,
}: Locale): Partial<AriaLabelConfig> => ({
  "node.a11yDescription.default": nodes.nodeHelp,
  "node.a11yDescription.ariaLiveMessage": ({ x, y }) =>
    nodes.moved(number(Math.round(x)), number(Math.round(y))),
  "edge.a11yDescription.default": nodes.wireHelp,
  "handle.ariaLabel": nodes.port,
});

function EditorNode({ id, type, data, selected, dragging }: NodeProps) {
  const { kinds, update, remove } = useEditor();
  const kind = kinds.find((item) => item.type === type)!;
  const { Body } = kind;
  return (
    <KindContext value={kind}>
      <div data-dragging={dragging}>
        <NodeCard
          title={kind.title}
          icon={kind.icon}
          width={kind.width}
          selected={selected}
          onRemove={() => remove(id)}
        >
          <Body id={id} data={data} update={(patch) => update(id, patch)} />
        </NodeCard>
      </div>
    </KindContext>
  );
}

function EditorWire({
  id,
  source,
  sourceHandleId,
  selected,
  ...position
}: EdgeProps) {
  const { kinds, portTypes, disconnect, nodesSelected } = useEditor();
  const { system } = useLocale();
  const type = useNodesStore((store) => store.nodeLookup.get(source)?.type);
  const port = findPort(kinds, type, "output", sourceHandleId);
  const [path, x, y] = getBezierPath(position);
  return (
    <>
      <NodeWire
        path={path}
        color={port ? portTypes[port.type].color : "currentColor"}
        state={selected ? "selected" : "idle"}
      />
      <EdgeToolbar
        edgeId={id}
        x={x}
        y={y}
        isVisible={!!selected && !nodesSelected}
      >
        <div className="nodrag nopan rounded-full bg-panel shadow-md">
          <IconButton
            label={system.nodes.removeWire}
            onClick={() => disconnect(id)}
          >
            <X size={13} />
          </IconButton>
        </div>
      </EdgeToolbar>
    </>
  );
}

function PulledWire({
  fromNode,
  fromHandle,
  fromX,
  fromY,
  fromPosition,
  toX,
  toY,
  toPosition,
  connectionStatus,
}: ConnectionLineComponentProps) {
  const { kinds, portTypes } = useEditor();
  const side = fromHandle.type === "source" ? "output" : "input";
  const port = findPort(kinds, fromNode.type, side, fromHandle.id);
  const [path] = getBezierPath({
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: toPosition,
  });
  return (
    <NodeWire
      path={path}
      color={port ? portTypes[port.type].color : "currentColor"}
      state={connectionStatus === "invalid" ? "invalid" : "pulling"}
    />
  );
}
const none: never[] = [];
const edgeTypes = { wire: EditorWire };

/**
 * Rendering the graph again waits for the zoom to settle, so that mounting
 * nodes does not break the gesture. It is a component of its own because it
 * follows every step of the zoom.
 */
function ZoomWatch({ onSettle }: { onSettle: (far: boolean) => void }) {
  const zoom = useViewportStore((store) => store.transform[2]);
  useEffect(() => {
    const timer = setTimeout(() => onSettle(zoom < READABLE), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [zoom, onSettle]);
  return null;
}

type Palette = {
  /** Corner of the menu inside the editor. */
  at: Point;
  /** Where the new node goes, in canvas coordinates. */
  place: Point;
  /** The loose end of a wire dropped on the empty canvas. */
  from?: { node: string; handle: string; side: PortSide; type: string };
};
type Props = {
  graph: NodeGraph;
  /** Keep it outside of render: a new array renders every node again. */
  kinds: NodeKind[];
  portTypes: PortTypes;
  label: string;
};

function Editor({ graph, kinds, portTypes, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const reconnecting = useRef(false);
  const locale = useLocale();
  /** Ctrl or Cmd was held: the click adds to the selection. */
  const adding = useRef(false);
  const flow = useReactFlow();
  const [palette, setPalette] = useState<Palette | null>(null);
  const { nodes, edges, update, remove, disconnect } = graph;
  const crowded = nodes.length > CROWD;
  // Drawing starts at once: one late frame would mount thousands of nodes.
  const tooFar = useViewportStore((store) => store.transform[2] < READABLE);
  const [settledFar, setSettledFar] = useState(true);
  const overview = crowded && (tooFar || settledFar);
  const far = useOverview(graph, overview);
  const nodesSelected = nodes.some((node) => node.selected);
  const pulled = useConnection((wire) => {
    if (!wire.inProgress) return "";
    const side = wire.fromHandle.type === "source" ? "output" : "input";
    const port = findPort(kinds, wire.fromNode.type, side, wire.fromHandle.id);
    return `${side}:${port?.type}`;
  });
  const nodeTypes = Object.fromEntries(
    kinds.map((kind) => [kind.type, EditorNode]),
  );

  const held = useConnection((wire) =>
    wire.inProgress ? wire.fromNode.id : "",
  );
  const shown = useWindow(nodes, edges, crowded && !overview, held);

  function fit(duration = 240) {
    const { width, height } = host.current!.getBoundingClientRect();
    const bounds = boundsOf(nodes);
    flow.setViewport(
      getViewportForBounds(bounds, width, height, MIN_ZOOM, 1, "5%"),
      { duration },
    );
  }
  function openPalette(screen: Point, from?: Palette["from"], place?: Point) {
    const box = host.current!.getBoundingClientRect();
    const fit = (value: number, limit: number) =>
      Math.max(8, Math.min(value, limit));
    setPalette({
      at: {
        x: fit(screen.x - box.left, box.width - 232),
        y: fit(screen.y - box.top, box.height - 390),
      },
      place: place ?? flow.screenToFlowPosition(screen),
      from,
    });
  }
  /** Shortcuts need focus, and it is lost with the button that had it. */
  function refocus() {
    host.current!.focus({ preventScroll: true });
  }
  /** For focus that React Flow drops, not for focus the user moved away. */
  function reclaimFocus() {
    if (document.activeElement === document.body) refocus();
  }
  function closePalette() {
    setPalette(null);
    // On blur the focus has already gone elsewhere and should stay there.
    if (host.current!.contains(document.activeElement)) refocus();
  }
  /** Port of `kind` that the loose wire fits. */
  function mate(kind: NodeKind, from: NonNullable<Palette["from"]>) {
    const ports = from.side === "output" ? kind.inputs : kind.outputs;
    return ports.find((port) => port.type === from.type);
  }
  function pick(kind: NodeKind) {
    if (!palette) return;
    const { place, from } = palette;
    const x = from?.side === "input" ? place.x - (kind.width ?? 220) : place.x;
    graph.add(kind, { x, y: place.y - 18 }, (id): Connection | undefined => {
      const port = from && mate(kind, from);
      if (!port) return undefined;
      const old = { node: from.node, handle: from.handle };
      const fresh = { node: id, handle: port.id };
      const [out, into] = from.side === "output" ? [old, fresh] : [fresh, old];
      return {
        source: out.node,
        sourceHandle: out.handle,
        target: into.node,
        targetHandle: into.handle,
      };
    });
    closePalette();
  }

  /**
   * A press on a connected input takes its wire off, as node editors do. React
   * Flow keeps that on an anchor beside the port, so the press is passed on.
   */
  function takeWire(event: MouseEvent<HTMLDivElement>) {
    const port = (event.target as Element).closest<HTMLElement>(
      ".suno-port.target[data-connected=true]",
    );
    if (!port || event.button !== 0) return;
    const { nodeid, handleid } = port.dataset;
    const edge = graph.edges.find(
      (item) => item.target === nodeid && item.targetHandle === handleid,
    );
    const anchor =
      edge &&
      host.current!.querySelector(
        `.react-flow__edge[data-id="${CSS.escape(edge.id)}"] .react-flow__edgeupdater-target`,
      );
    if (!anchor) return;
    event.stopPropagation();
    anchor.dispatchEvent(new window.MouseEvent("mousedown", event.nativeEvent));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // React Flow blurs the node on Escape, one frame later.
    if (event.key === "Escape") requestAnimationFrame(reclaimFocus);
    const target = event.target as HTMLElement;
    const typing = target.closest("input:not([type=range]), textarea, select");
    if (typing) return;
    // event.code, not event.key: shortcuts must work in the Russian layout.
    const mod = event.ctrlKey || event.metaKey;
    const remove = event.code === "Delete" || event.code === "Backspace";
    if (mod && event.code === "KeyZ")
      event.shiftKey ? graph.redo() : graph.undo();
    else if (mod && event.code === "KeyY") graph.redo();
    else if (mod && event.code === "KeyD") graph.duplicateSelected();
    else if (mod && event.code === "KeyA") graph.selectAll();
    else if (!mod && remove && !target.closest("input")) {
      if ([...graph.nodes, ...graph.edges].some((item) => item.selected))
        graph.removeSelected();
    } else return;
    event.preventDefault();
  }

  return (
    <EditorContext
      value={{
        kinds,
        portTypes,
        update,
        remove: (id) => {
          remove(id);
          refocus();
        },
        disconnect: (id) => {
          disconnect(id);
          refocus();
        },
        nodesSelected,
      }}
    >
      <div
        ref={host}
        role="application"
        aria-label={label}
        tabIndex={-1}
        className="suno-node-editor relative size-full overflow-hidden bg-paper focus-visible:shadow-none"
        onMouseDownCapture={(event) => {
          far.onMouseDownCapture(event);
          takeWire(event);
        }}
        onTouchStartCapture={far.onTouchStartCapture}
        onPointerMove={far.onPointerMove}
        onPointerUp={far.onPointerUp}
        onPointerCancel={far.onPointerCancel}
        onKeyDown={onKeyDown}
        onKeyDownCapture={(event) => {
          adding.current = event.ctrlKey || event.metaKey;
          // React Flow nudges the node itself; note where it was before that.
          const node = (event.target as Element).matches(".react-flow__node");
          if (node && event.key.startsWith("Arrow")) graph.record("nudge");
        }}
        onPointerDownCapture={(event) => {
          adding.current = event.ctrlKey || event.metaKey;
          // The canvas is not focusable by itself, and shortcuts need focus.
          if (!event.currentTarget.contains(document.activeElement))
            event.currentTarget.focus({ preventScroll: true });
          far.onPointerDownCapture(event);
        }}
        onDoubleClick={(event) => {
          const target = event.target as Element;
          const node = far.find(event);
          if (node) {
            const { x, y, width, height } = boundsOf([node]);
            flow.setCenter(x + width / 2, y + height / 2, {
              zoom: 1,
              duration: 320,
            });
          } else if (target.classList.contains("react-flow__pane"))
            openPalette({ x: event.clientX, y: event.clientY });
        }}
      >
        <PulledContext value={pulled}>
          <ReactFlow
            nodes={overview ? none : shown.nodes}
            edges={overview ? none : shown.edges}
            onlyRenderVisibleElements={crowded}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={{
              type: "wire",
              ariaLabel: locale.system.nodes.wire,
            }}
            connectionLineComponent={PulledWire}
            onNodesChange={(changes) => {
              const handles = new Map<string, NodeHandle[]>();
              for (const { id } of changes.getByType("dimensions")) {
                const ports = flow.getInternalNode(id)?.internals.handleBounds;
                if (ports)
                  handles.set(id, [
                    ...(ports.source ?? []),
                    ...(ports.target ?? []),
                  ]);
              }
              const fresh =
                !adding.current &&
                changes.getByType("select").some((change) => change.selected);
              graph.onNodesChange(
                changes,
                handles,
                fresh ? new Set(shown.nodes.map((node) => node.id)) : undefined,
              );
            }}
            onEdgesChange={graph.onEdgesChange}
            onNodeDragStart={() => graph.record()}
            onSelectionDragStart={() => graph.record()}
            isValidConnection={(wire) => canConnect(graph, kinds, wire)}
            onConnect={graph.connect}
            onReconnect={graph.reconnect}
            onReconnectStart={() => {
              reconnecting.current = true;
            }}
            onReconnectEnd={(_, edge, __, state) => {
              reconnecting.current = false;
              if (!state.isValid && !state.toHandle) graph.disconnect(edge.id);
            }}
            onConnectEnd={(_, state) => {
              const { fromNode, fromHandle, toHandle, to } = state;
              if (reconnecting.current) return;
              if (!fromNode || !fromHandle?.id || toHandle || state.toNode)
                return;
              const side = fromHandle.type === "source" ? "output" : "input";
              const port = findPort(kinds, fromNode.type, side, fromHandle.id);
              if (!port || !to) return;
              openPalette(
                flow.flowToScreenPosition(to),
                {
                  node: fromNode.id,
                  handle: fromHandle.id,
                  side,
                  type: port.type,
                },
                to,
              );
            }}
            onPaneContextMenu={(event) => {
              event.preventDefault();
              openPalette({ x: event.clientX, y: event.clientY });
            }}
            onPaneClick={far.clearSelection}
            onSelectionStart={() => graph.select([])}
            onMoveEnd={(event) => {
              // The focused node may have left the screen and the page with it.
              if (event) reclaimFocus();
            }}
            onInit={() => fit(0)}
            deleteKeyCode={null}
            zoomOnDoubleClick={false}
            connectionRadius={28}
            minZoom={MIN_ZOOM}
            maxZoom={2}
            ariaLabelConfig={labelsOf(locale)}
            attributionPosition="top-right"
          >
            <Background gap={20} size={1.5} />
            <ZoomWatch onSettle={setSettledFar} />
            {overview && (
              <NodeOverview nodes={nodes} edges={edges} marquee={far.marquee} />
            )}
          </ReactFlow>
        </PulledContext>
        <NodeMap nodes={nodes} />

        <CanvasToolbar
          canUndo={graph.canUndo}
          canRedo={graph.canRedo}
          onUndo={graph.undo}
          onRedo={graph.redo}
          onFit={() => fit()}
          onAdd={() => {
            const box = host.current!.getBoundingClientRect();
            const middle = {
              x: box.left + box.width / 2,
              y: box.top + box.height / 2,
            };
            openPalette(
              { x: middle.x - 112, y: box.bottom },
              undefined,
              flow.screenToFlowPosition(middle),
            );
          }}
        />
        {palette && (
          <NodePalette
            kinds={
              palette.from
                ? kinds.filter((kind) => mate(kind, palette.from!))
                : kinds
            }
            style={{ left: palette.at.x, top: palette.at.y }}
            onPick={pick}
            onClose={closePalette}
          />
        )}
      </div>
    </EditorContext>
  );
}

export function NodeEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
