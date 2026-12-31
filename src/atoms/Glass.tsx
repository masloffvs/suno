import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  attachLens,
  detectGlass,
  glassDefaults,
  type GlassSettings,
} from "./glass-lens";

const GlassContext = createContext<GlassSettings>(glassDefaults);

/** Sets glass quality and shape for everything inside, modals included. */
export function GlassProvider({
  settings,
  children,
}: {
  settings: Partial<GlassSettings>;
  children: ReactNode;
}) {
  const parent = useContext(GlassContext);
  return (
    <GlassContext value={{ ...parent, ...settings }}>{children}</GlassContext>
  );
}

/**
 * Turns the element holding the returned ref into glass; pair with `suno-glass`.
 * With `solid` the element only learns the quality level, e.g. for its scrim.
 */
export function useGlass<T extends HTMLElement>(
  override?: Partial<GlassSettings>,
  solid = false,
) {
  const ref = useRef<T>(null);
  const { quality, bezel, depth, blur } = {
    ...useContext(GlassContext),
    ...override,
  };
  useLayoutEffect(() => {
    const node = ref.current!;
    const level = quality === "auto" ? detectGlass() : quality;
    node.dataset.glass = level;
    if (level === "refract" && !solid)
      return attachLens(node, { bezel, depth, blur });
  }, [quality, bezel, depth, blur, solid]);
  return ref;
}

export function Glass({
  settings,
  className = "",
  ...props
}: Omit<ComponentProps<"div">, "ref"> & {
  settings?: Partial<GlassSettings>;
}) {
  const ref = useGlass<HTMLDivElement>(settings);
  return <div ref={ref} className={`suno-glass ${className}`} {...props} />;
}
