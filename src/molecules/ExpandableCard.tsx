import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { Dialog } from "../atoms/Dialog";
import { IconButton } from "../atoms/IconButton";
import { cardTones, MetricFace, type MetricCardProps } from "./MetricCard";
import { useLocale } from "../i18n";

const REST = "inset(0px 0px 0px 0px round 21px)";

/**
 * Grows the dialog out of the card, or folds it back.
 * Clipping instead of scaling keeps text and graphics undistorted, and the
 * [data-morph] parts travel between their places in the card and the dialog.
 */
function morph(card: HTMLElement, dialog: HTMLElement, opening: boolean) {
  const parts = [...dialog.querySelectorAll<HTMLElement>("[data-morph]")];
  const reveal = [...dialog.querySelectorAll<HTMLElement>("[data-reveal]")];
  const moving = [dialog, ...parts, ...reveal];
  // Closing may interrupt opening, so it starts from whatever is on screen.
  const current = moving.map((node) => {
    const { transform, clipPath, opacity } = getComputedStyle(node);
    return { transform, clipPath, opacity };
  });
  for (const node of moving)
    for (const animation of node.getAnimations()) animation.cancel();

  const from = card.getBoundingClientRect(),
    to = dialog.getBoundingClientRect();
  const dx = from.left - to.left,
    dy = from.top - to.top;
  // Measure every part before the dialog starts moving and carries them along.
  const origins = [...card.querySelectorAll("[data-morph]")];
  const offsets = parts.map((part, i) => {
    const a = origins[i].getBoundingClientRect(),
      b = part.getBoundingClientRect();
    return `translate(${a.left - b.left - dx}px, ${a.top - b.top - dy}px)`;
  });
  const right = Math.max(0, to.width - from.width),
    bottom = Math.max(0, to.height - from.height);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timing: KeyframeAnimationOptions = {
    duration: reduced ? 0 : opening ? 380 : 280,
    easing: "cubic-bezier(0.22, 0.8, 0.24, 1)",
    fill: opening ? "none" : "forwards",
  };
  const play = (
    node: HTMLElement,
    folded: Keyframe,
    rest: Keyframe,
    now: Keyframe,
    options = timing,
  ) => node.animate(opening ? [folded, rest] : [now, folded], options);

  const main = play(
    dialog,
    {
      transform: `translate(${dx}px, ${dy}px)`,
      clipPath: `inset(0px ${right}px ${bottom}px 0px round 21px)`,
    },
    { transform: "none", clipPath: REST },
    {
      transform: current[0].transform,
      clipPath: current[0].clipPath === "none" ? REST : current[0].clipPath,
    },
  );
  parts.forEach((part, i) =>
    play(
      part,
      { transform: offsets[i] },
      { transform: "none" },
      { transform: current[1 + i].transform },
    ),
  );
  reveal.forEach((node, i) =>
    play(
      node,
      { opacity: 0 },
      { opacity: 1 },
      { opacity: current[1 + parts.length + i].opacity },
      reduced
        ? timing
        : opening
          ? { duration: 240, delay: 120, fill: "backwards" }
          : { duration: 120, fill: "forwards" },
    ),
  );
  return main;
}

/** A metric card that unfolds into a modal version of itself with details. */
export function ExpandableCard({
  label,
  value,
  children,
  tone = "plain",
  details,
}: Omit<MetricCardProps, "label"> & { label: string; details: ReactNode }) {
  const id = useId();
  const { system } = useLocale();
  const card = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  useLayoutEffect(() => {
    if (phase === "closed") return;
    const dialog = content.current!.closest("dialog")!;
    const animation = morph(card.current!, dialog, phase === "open");
    if (phase === "closing") animation.onfinish = () => setPhase("closed");
  }, [phase]);
  const open = phase !== "closed";
  return (
    <>
      <section
        ref={card}
        data-expanded={open}
        className={`suno-expandable card-surface relative flex min-w-0 items-center gap-1 overflow-hidden px-4 py-3 ${cardTones[tone]}`}
      >
        <MetricFace
          label={
            <button
              type="button"
              aria-haspopup="dialog"
              className="text-left after:absolute after:inset-0 focus-visible:shadow-none"
              onClick={() => {
                setWidth(card.current!.offsetWidth);
                setPhase("open");
              }}
            >
              {label}
            </button>
          }
          value={value}
        >
          {children}
        </MetricFace>
      </section>
      <Dialog
        open={open}
        onClose={() => {
          if (phase === "open") setPhase("closing");
        }}
        placement="expand"
        surface="solid"
        aria-labelledby={id}
        data-closing={phase === "closing" || undefined}
        className={`max-h-[90dvh] ${cardTones[tone]}`}
        style={{ width: `min(max(440px, ${width}px), 100vw - 16px)` }}
      >
        {open && (
          <div ref={content}>
            <header className="flex items-center gap-1 px-4 py-3">
              <MetricFace id={id} label={label} value={value}>
                {children}
              </MetricFace>
              <div data-reveal className="-mr-1 ml-2 self-start">
                <IconButton
                  label={system.card.collapse}
                  className="inline-grid size-6 place-items-center rounded opacity-80 hover:bg-current/15 hover:opacity-100"
                  onClick={() => setPhase("closing")}
                >
                  <X size={16} />
                </IconButton>
              </div>
            </header>
            <div data-reveal className="px-4 pt-1 pb-4">
              {details}
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
