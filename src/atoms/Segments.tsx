import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function Segments({
  values,
  value,
  onChange,
  label,
}: {
  values: readonly string[];
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div
      role="group"
      aria-label={label}
      className="isolate flex rounded-[10px] bg-paper p-0.5"
    >
      {values.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={item === value}
          onClick={() => onChange(item)}
          className="relative h-6 flex-1 px-0.5 text-xs text-muted hover:text-ink aria-pressed:text-ink sm:px-2"
        >
          {item === value && (
            <motion.span
              aria-hidden="true"
              layoutId={reduced ? undefined : id}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute inset-0 rounded-lg bg-panel shadow-sm"
            />
          )}
          <span className="relative">{item}</span>
        </button>
      ))}
    </div>
  );
}
