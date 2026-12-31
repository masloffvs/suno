import { Maximize, Plus, Redo2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { useReactFlow, useViewport } from "@xyflow/react";
import { Glass } from "../atoms/Glass";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export function CanvasToolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAdd,
  onFit,
}: {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAdd: () => void;
  onFit: () => void;
}) {
  const flow = useReactFlow();
  const { system, number } = useLocale();
  const { zoom } = useViewport();
  const divider = <span className="mx-1 h-4 w-px bg-ink/15" />;
  return (
    <div
      role="toolbar"
      aria-label={system.nodes.canvas}
      className="absolute bottom-3 left-1/2 z-[6] -translate-x-1/2"
    >
      <Glass className="flex items-center gap-0.5 rounded-[14px] p-1">
        <IconButton label={system.nodes.add} onClick={onAdd}>
          <Plus size={15} />
        </IconButton>
        {divider}
        <IconButton
          label={system.nodes.undo}
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={15} />
        </IconButton>
        <IconButton
          label={system.nodes.redo}
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 size={15} />
        </IconButton>
        {divider}
        <IconButton
          label={system.nodes.zoomOut}
          onClick={() => flow.zoomOut({ duration: 160 })}
        >
          <ZoomOut size={15} />
        </IconButton>
        <span className="w-9 text-center text-[11px] tabular-nums">
          {number(zoom, { style: "percent" })}
        </span>
        <IconButton
          label={system.nodes.zoomIn}
          onClick={() => flow.zoomIn({ duration: 160 })}
        >
          <ZoomIn size={15} />
        </IconButton>
        <IconButton label={system.nodes.fit} onClick={onFit}>
          <Maximize size={14} />
        </IconButton>
      </Glass>
    </div>
  );
}
