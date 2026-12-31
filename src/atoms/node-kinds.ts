import {
  createContext,
  useContext,
  type ComponentType,
  type ReactNode,
} from "react";

export type PortSpec = { id: string; label: string; type: string };
export type NodeData = Record<string, unknown>;
export type NodeBodyProps<Data extends NodeData = any> = {
  id: string;
  data: Data;
  update: (patch: Partial<Data>) => void;
};
/** Everything the editor needs to offer, draw and wire one sort of node. */
export type NodeKind = {
  type: string;
  title: string;
  group: string;
  icon: ReactNode;
  width?: number;
  /** Usual height. Nodes that were never on screen are drawn with it. */
  height?: number;
  inputs: PortSpec[];
  outputs: PortSpec[];
  data: NodeData;
  /** Places its ports itself with <NodeInput> and <NodeOutput>. */
  Body: ComponentType<NodeBodyProps>;
};
/** Only ports of the same type connect; the colour tells types apart. */
export type PortTypes = Record<string, { label: string; color: string }>;
export type PortSide = "input" | "output";

export type EditorConfig = {
  kinds: NodeKind[];
  portTypes: PortTypes;
  update: (id: string, patch: NodeData) => void;
  remove: (id: string) => void;
  disconnect: (edgeId: string) => void;
  /** Wires caught in a node selection do not offer their own buttons. */
  nodesSelected: boolean;
};
export const EditorContext = createContext<EditorConfig | null>(null);
export function useEditor() {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("Missing NodeEditor");
  return editor;
}
/** "side:type" of the port a wire is being pulled from, or "". */
export const PulledContext = createContext("");
/** The kind of the node being rendered. */
export const KindContext = createContext<NodeKind | null>(null);

export function findPort(
  kinds: NodeKind[],
  nodeType: string | undefined,
  side: PortSide,
  id: string | null | undefined,
) {
  const kind = kinds.find((item) => item.type === nodeType);
  return kind?.[side === "input" ? "inputs" : "outputs"].find(
    (port) => port.id === id,
  );
}
