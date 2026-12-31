import { Check, Minus } from "lucide-react";

type Props = {
  /** For a visible `<label htmlFor>` next to the box. */
  id?: string;
  label: string;
  checked: boolean;
  mixed?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  /** `shift` lets a list treat the change as a range. */
  onChange: (checked: boolean, shift: boolean) => void;
};
export function Checkbox({
  id,
  label,
  checked,
  mixed = false,
  disabled,
  tabIndex,
  onChange,
}: Props) {
  const Icon = mixed ? Minus : Check;
  return (
    <label className="relative inline-grid size-5 place-items-center align-middle">
      <input
        id={id}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        tabIndex={tabIndex}
        ref={(node) => {
          if (node) node.indeterminate = mixed;
        }}
        onChange={(e) =>
          onChange(
            e.target.checked,
            Boolean((e.nativeEvent as MouseEvent).shiftKey),
          )
        }
        className="peer size-3.5 cursor-pointer appearance-none rounded-[5px] bg-muted/25 checked:bg-forest indeterminate:bg-forest disabled:cursor-default disabled:opacity-40 forced-colors:appearance-auto"
      />
      <Icon
        aria-hidden="true"
        size={12}
        strokeWidth={3}
        className="pointer-events-none absolute hidden text-accent peer-checked:block peer-indeterminate:block forced-colors:invisible"
      />
    </label>
  );
}
