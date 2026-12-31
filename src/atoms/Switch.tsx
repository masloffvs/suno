import { motion, useReducedMotion } from "framer-motion";

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="w-7 rounded-full bg-line p-0.5 motion-safe:transition-colors aria-checked:bg-forest"
    >
      <motion.span
        initial={false}
        animate={{ x: checked ? 12 : 0 }}
        transition={{ duration: reduced ? 0 : 0.13, ease: "easeOut" }}
        className={`block size-3 rounded-full ${checked ? "bg-accent" : "bg-white"}`}
      />
    </button>
  );
}
