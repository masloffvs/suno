import { Select } from "../atoms/Select";

export type Filter = {
  /** Accessible name, such as "Period". */
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
};

/** A row of drop-downs that narrow what is shown below. */
export function Filters({ items }: { items: readonly Filter[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((filter) => (
        <Select
          key={filter.label}
          aria-label={filter.label}
          value={filter.value}
          onChange={(event) => filter.onChange(event.target.value)}
        >
          {filter.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ))}
    </div>
  );
}
