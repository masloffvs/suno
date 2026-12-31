import { useContext, type ReactNode } from "react";
import { useNodeConnections } from "@xyflow/react";
import {
  findPort,
  KindContext,
  PulledContext,
  useEditor,
  type PortSide,
} from "../atoms/node-kinds";
import { NodePort } from "../atoms/NodePort";

function usePort(id: string, side: PortSide) {
  const { kinds, portTypes } = useEditor();
  const kind = useContext(KindContext);
  const port = findPort(kinds, kind?.type, side, id);
  if (!port) throw new Error(`Unknown ${side} "${id}" of ${kind?.type}`);
  const connected =
    useNodeConnections({
      handleType: side === "input" ? "target" : "source",
      handleId: id,
    }).length > 0;
  const pulled = useContext(PulledContext);
  const mate = side === "input" ? "output" : "input";
  const dimmed = pulled !== "" && pulled !== `${mate}:${port.type}`;
  const { color, label } = portTypes[port.type];
  return {
    port,
    connected,
    handle: (
      <NodePort
        id={id}
        side={side}
        label={port.label + " · " + label}
        color={color}
        connected={connected}
        dimmed={dimmed}
      />
    ),
  };
}

/** An input row. Its own control steps aside once a wire supplies the value. */
export function NodeInput({
  port: id,
  value,
  children,
}: {
  port: string;
  /** What the wire currently brings, for the reader. */
  value?: ReactNode;
  children?: ReactNode;
}) {
  const { port, connected, handle } = usePort(id, "input");
  return (
    <div className="relative px-3">
      {handle}
      {children && !connected ? (
        <div className="nodrag cursor-default pt-1">{children}</div>
      ) : (
        <div className="flex h-7 items-center justify-between gap-2 text-xs">
          {port.label}
          {connected && value != null && (
            <span className="truncate text-muted tabular-nums">{value}</span>
          )}
        </div>
      )}
    </div>
  );
}

/** Controls without a port. Dragging inside them does not move the node. */
export function NodeControl({ children }: { children: ReactNode }) {
  return <div className="nodrag cursor-default px-3 pt-1.5">{children}</div>;
}

export function NodeOutput({ port: id }: { port: string }) {
  const { port, handle } = usePort(id, "output");
  return (
    <div className="relative flex h-7 items-center justify-end px-3 text-xs">
      {port.label}
      {handle}
    </div>
  );
}
