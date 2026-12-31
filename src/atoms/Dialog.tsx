import { useLayoutEffect, type ComponentProps } from "react";
import { useGlass } from "./Glass";

const placements = {
  center: "suno-modal m-auto overflow-auto",
  right: "suno-drawer",
  /** No motion of its own: the owner animates it. */
  expand: "suno-expand m-auto overflow-auto",
};

/**
 * Native modal dialog: focus trap, Escape, click outside, enter/exit motion.
 * The glass sits on the <dialog> itself: an animated opacity or filter on a
 * parent would cut a nested glass off from the page behind it.
 */
export function Dialog({
  open,
  onClose,
  placement = "center",
  surface = "glass",
  className = "",
  ...props
}: Omit<ComponentProps<"dialog">, "ref" | "open" | "onClose"> & {
  open: boolean;
  onClose: () => void;
  placement?: keyof typeof placements;
  surface?: "glass" | "solid";
}) {
  const ref = useGlass<HTMLDialogElement>(undefined, surface === "solid");
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open, ref]);
  return (
    <dialog
      ref={ref}
      className={`${placements[placement]} card-surface ${surface === "glass" ? "suno-glass text-ink" : ""} ${className}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      {...props}
    />
  );
}
