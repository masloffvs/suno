import { Check } from "lucide-react";
import { useLocale } from "../i18n";
type Props = {
  options: readonly { label: string; color: string }[];
  value: string;
  onChange: (color: string) => void;
};
export function AccentPicker({ options, value, onChange }: Props) {
  const { system } = useLocale();
  return (
    <div
      role="group"
      aria-label={system.accent.label}
      className="flex items-center gap-0.5"
    >
      {options.map(({ label, color }) => (
        <button
          key={color}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
          className="grid size-6 place-items-center rounded-full aria-pressed:bg-paper"
        >
          <span
            style={{ backgroundColor: color }}
            className="grid text-black size-4 place-items-center rounded-full motion-safe:transition-transform hover:scale-110"
          >
            {value === color && <Check size={12} strokeWidth={3} />}
          </span>
        </button>
      ))}
    </div>
  );
}
