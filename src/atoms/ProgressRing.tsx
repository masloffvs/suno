import { arc } from "d3-shape";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  motion,
} from "framer-motion";
import { useEffect } from "react";
const ring = arc<number>()
  .innerRadius(18)
  .outerRadius(21)
  .cornerRadius(1.5)
  .startAngle(0)
  .endAngle((t) => 2 * Math.PI * t);
export function ProgressRing({ fraction }: { fraction: number }) {
  const reduced = useReducedMotion();
  const value = useMotionValue(fraction);
  const d = useTransform(value, (t) => ring(Math.min(1, Math.max(0, t))) ?? "");
  useEffect(() => {
    const animation = animate(value, fraction, {
      duration: reduced ? 0 : 0.25,
    });
    return () => animation.stop();
  }, [fraction, reduced, value]);
  return (
    <svg
      width={48}
      height={48}
      viewBox="-24 -24 48 48"
      className="fill-current"
      aria-hidden="true"
    >
      <path d={ring(1) ?? ""} opacity={0.18} />
      <motion.path d={d} />
    </svg>
  );
}
