import { useId } from "react";
import { useLocale } from "../i18n";
import { DriverLogo } from "./DriverLogo";
import type { Driver } from "./DriverPicker";

/** A small driver picker for a form: logos and names in a grid. */
export function DriverGrid<Id extends string>({
  drivers,
  value,
  onChange,
}: {
  drivers: readonly Driver<Id>[];
  value: Id | null;
  onChange: (id: Id) => void;
}) {
  const { system } = useLocale();
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={system.drivers.label}
      className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-1.5 text-xs"
    >
      {drivers.map((driver) => (
        <label
          key={driver.id}
          title={driver.about}
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-paper p-1.5 hover:bg-line/60 has-checked:bg-line has-checked:shadow-[inset_0_0_0_2px_var(--color-leaf)] has-focus-visible:shadow-[0_0_0_3px_var(--color-leaf)] has-disabled:cursor-default has-disabled:opacity-40"
        >
          <input
            type="radio"
            name={name}
            value={driver.id}
            checked={driver.id === value}
            disabled={driver.disabled}
            onChange={() => onChange(driver.id)}
            className="sr-only"
          />
          <span className="w-11 shrink-0 [&>*]:w-full">
            {driver.art ?? <DriverLogo driver={driver.id} />}
          </span>
          <span className="min-w-0 truncate font-medium">{driver.name}</span>
        </label>
      ))}
    </div>
  );
}
