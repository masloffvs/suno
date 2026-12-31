import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale } from "../i18n";

export function CodeInput({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (next: string) => void;
  invalid?: boolean;
}) {
  const reduced = useReducedMotion();
  const { system } = useLocale();
  const [caret, setCaret] = useState(value.length);
  return (
    <div className="group/code relative">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        aria-label={system.code.label}
        aria-invalid={invalid}
        value={value}
        onSelect={(event) =>
          setCaret(event.currentTarget.selectionStart ?? value.length)
        }
        onChange={(event) => {
          const field = event.currentTarget;
          const digits = field.value.replace(/\D/g, "").slice(0, 6);
          setCaret(
            Math.min(field.selectionStart ?? digits.length, digits.length),
          );
          onChange(digits);
        }}
        className="absolute inset-0 z-10 size-full cursor-text opacity-0 focus-visible:shadow-none"
      />
      <div aria-hidden="true" className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={`relative grid h-12 place-items-center overflow-hidden rounded-xl bg-paper text-xl font-medium tabular-nums motion-safe:transition-colors motion-safe:duration-150 ${i === Math.min(caret, 5) ? "group-focus-within/code:bg-accent/25" : ""} ${invalid ? "text-red-500" : ""}`}
          >
            <AnimatePresence initial={false}>
              {value[i] ? (
                <motion.span
                  key={value[i]}
                  className="absolute"
                  initial={
                    reduced
                      ? false
                      : { opacity: 0, y: 9, scale: 0.72, filter: "blur(3px)" }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: -7, scale: 0.8, filter: "blur(2px)" }
                  }
                  transition={{ duration: reduced ? 0 : 0.17, ease: "easeOut" }}
                >
                  {value[i]}
                </motion.span>
              ) : (
                <span key="empty" className="text-muted">
                  ·
                </span>
              )}
            </AnimatePresence>
          </span>
        ))}
      </div>
    </div>
  );
}
