import { useId } from "react";
type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
};
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: Props) {
  const id = useId();
  return (
    <div className="space-y-0.5">
      <label htmlFor={id} className="flex items-center justify-between text-xs">
        {label}
        <span
          aria-hidden="true"
          className="rounded-md bg-paper px-1.5 py-0.5 font-medium text-leaf tabular-nums"
        >
          {value}
          {unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={value + unit}
        className="suno-range"
        style={{
          backgroundImage: `linear-gradient(to right,var(--color-leaf) ${(100 * (value - min)) / (max - min)}%,var(--color-line) 0)`,
        }}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  );
}
