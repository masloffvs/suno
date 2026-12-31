import { useEffect, useState, type RefObject } from "react";

/**
 * A box that stays above the kit's dialogs and drawers and keeps the theme.
 *
 * It is a popover, so it lives in the top layer, where no z-index is needed.
 * That is not enough for a modal dialog: it makes everything outside itself
 * inert. So the box moves into the topmost open one, and back to the themed
 * element around `anchor` when the last one is closed. Render into it with
 * createPortal; a move does not remount what is inside.
 */
export function useTopLayer(
  anchor: RefObject<Element | null>,
  className: string,
  /** Called after a move: hover and focus do not survive one. */
  onMove: () => void,
) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = document.createElement("div");
    node.popover = "manual";
    node.className = className;
    const dialogs = document.getElementsByTagName("dialog");
    /** Open modal dialogs in the order they opened: the last one is on top. */
    let modals: HTMLDialogElement[] = [];

    function place() {
      modals = modals.filter((d) => d.isConnected && d.matches(":modal"));
      for (const dialog of Array.from(dialogs))
        if (dialog.matches(":modal") && !modals.includes(dialog))
          modals.push(dialog);
      const host =
        modals.at(-1) ??
        anchor.current?.closest("[data-theme]") ??
        document.querySelector("[data-theme]") ??
        document.body;
      if (node.parentElement === host && node.matches(":popover-open")) return;
      // Removal closes a popover, so it is opened again after every move.
      host.append(node);
      node.showPopover();
      onMove();
    }

    const observer = new MutationObserver((records) => {
      // A dialog that was closed and opened again goes back on top.
      modals = modals.filter(
        (dialog) =>
          !records.some((r) => r.type === "attributes" && r.target === dialog),
      );
      place();
    });
    place();
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributeFilter: ["open"],
    });
    setBox(node);
    return () => {
      observer.disconnect();
      node.remove();
    };
  }, [anchor, className, onMove]);
  return box;
}
