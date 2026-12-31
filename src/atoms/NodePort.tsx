import type { CSSProperties } from "react";
import { Handle, Position } from "@xyflow/react";
import type { PortSide } from "./node-kinds";

export function NodePort({
  id,
  side,
  label,
  color,
  connected,
  dimmed,
}: {
  id: string;
  side: PortSide;
  label: string;
  color: string;
  connected: boolean;
  /** Faded while a wire of another type is being pulled. */
  dimmed: boolean;
}) {
  return (
    <Handle
      id={id}
      type={side === "input" ? "target" : "source"}
      position={side === "input" ? Position.Left : Position.Right}
      title={label}
      className="suno-port"
      data-connected={connected}
      data-dimmed={dimmed}
      style={{ "--port": color } as CSSProperties}
    />
  );
}
