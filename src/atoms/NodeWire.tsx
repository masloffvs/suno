import type { CSSProperties } from "react";
import { BaseEdge } from "@xyflow/react";

export function NodeWire({
  path,
  color,
  state = "idle",
}: {
  path: string;
  color: string;
  state?: "idle" | "selected" | "pulling" | "invalid";
}) {
  const live = state === "pulling" || state === "invalid";
  return (
    <BaseEdge
      path={path}
      interactionWidth={live ? 0 : 20}
      className="suno-wire"
      data-state={state}
      style={{ "--port": color } as CSSProperties}
    />
  );
}
