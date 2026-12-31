import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "framer-motion";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export type WorkspaceLayer = {
  id: string;
  title: string;
  content: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
};

function Sheet({
  layer,
  index,
  depth,
}: {
  layer: WorkspaceLayer;
  index: number;
  depth: number;
}) {
  const present = useIsPresent();
  const { system } = useLocale();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    return () => {
      if (
        previous instanceof HTMLElement &&
        document.activeElement === document.body
      )
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <motion.section
      ref={ref}
      tabIndex={-1}
      aria-label={layer.title}
      inert={depth > 0 || !present}
      className="card-surface absolute inset-x-0 bottom-0 flex origin-top flex-col overflow-hidden bg-panel focus-visible:shadow-none"
      style={{ top: Math.min(index + 1, 3) * 12 }}
      initial={reduced ? false : { y: "100%" }}
      animate={{
        y: 0,
        scale: 1 - Math.min(depth, 2) * 0.035,
        opacity: depth ? 0.74 : 1,
      }}
      exit={{ y: reduced ? 0 : "100%" }}
      transition={
        reduced
          ? { duration: 0 }
          : { type: "spring", stiffness: 370, damping: 37 }
      }
    >
      <header className="flex min-h-11 flex-wrap items-center gap-2 px-3 py-2">
        <h2 className="mr-auto text-sm font-medium">{layer.title}</h2>
        {layer.actions}
        <IconButton
          label={system.workspace.close(layer.title)}
          onClick={layer.onClose}
        >
          <X size={16} />
        </IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">{layer.content}</div>
    </motion.section>
  );
}

export function WorkspaceStack({
  children,
  layers = [],
}: {
  children: ReactNode;
  layers?: WorkspaceLayer[];
}) {
  const reduced = useReducedMotion();
  const depth = Math.min(layers.length, 2);
  const top = layers.at(-1);
  useEffect(() => {
    if (!top) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !event.repeat) {
        event.preventDefault();
        top?.onClose();
      }
    }
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [top]);
  return (
    <div className="relative min-w-0 flex-1 overflow-hidden">
      <motion.div
        initial={false}
        inert={!!depth}
        className="relative isolate flex size-full origin-top gap-1"
        animate={{ scale: 1 - depth * 0.035, opacity: depth ? 0.65 : 1 }}
        transition={{ duration: reduced ? 0 : 0.24 }}
      >
        {children}
      </motion.div>
      <AnimatePresence>
        {layers.map((layer, index) => (
          <Sheet
            key={layer.id}
            layer={layer}
            index={index}
            depth={layers.length - index - 1}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
