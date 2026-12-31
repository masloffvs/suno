import { animate, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";

/** How the drawing gets from one state to the next: `t` runs from 0 to 1. */
export type Between<T> = (from: T, to: T) => (t: number) => T;

const lerp = (from: number, to: number, t: number) =>
  Number.isFinite(from) && Number.isFinite(to) ? from + (to - from) * t : to;

export { lerp };

/**
 * The state to draw. It follows `target`: whenever `signature` changes, it
 * eases from what is on screen, so an update in the middle of another one
 * carries on without a jump. The first state is drawn as it is.
 */
export function useTween<T>(
  target: T,
  signature: string,
  between: Between<T>,
  enabled = true,
) {
  const still = useReducedMotion() || !enabled;
  const [shown, setShown] = useState(target);
  const live = useRef({ value: target, signature, done: true });
  useLayoutEffect(() => {
    const state = live.current;
    if (state.done && state.signature === signature) return;
    const mix = between(state.value, target);
    const paint = (t: number) => {
      state.value = mix(t);
      setShown(() => state.value);
    };
    state.signature = signature;
    state.done = false;
    const finish = () => {
      paint(1);
      state.done = true;
    };
    if (still) return finish();
    // Before the browser paints, so the new data never flashes in place.
    paint(0);
    const controls = animate(0, 1, {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: paint,
      onComplete: finish,
    });
    return () => controls.stop();
    // `target` and `between` belong to the render that changed `signature`.
  }, [signature, still]);
  return shown;
}

/** Lists of numbers, place by place; a new place starts from `enter`. */
export const betweenNumbers =
  (enter?: number): Between<number[]> =>
  (from, to) =>
  (t) =>
    to.map((value, i) =>
      lerp(from[i] ?? enter ?? from.at(-1) ?? value, value, t),
    );
