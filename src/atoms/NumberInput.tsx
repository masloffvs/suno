import type { ComponentProps } from "react";

import { Input } from "./Input";

/**
 * A whole number that may be empty while it is being typed. `value` is NaN
 * then; on leaving the field it is brought back between `min` and `max`.
 */
export function NumberInput({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  className = "",
  ...props
}: Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "min" | "max" | "type"
> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <Input
      {...props}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      className={`tabular-nums ${className}`}
      value={Number.isNaN(value) ? "" : value}
      onChange={(event) => onChange(event.target.valueAsNumber)}
      onBlur={(event) => {
        const next = Number.isNaN(value)
          ? min
          : Math.min(max, Math.max(min, Math.round(value)));
        if (next !== value) onChange(next);
        props.onBlur?.(event);
      }}
    />
  );
}
