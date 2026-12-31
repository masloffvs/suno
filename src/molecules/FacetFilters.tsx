import { useId, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Checkbox } from "../atoms/Checkbox";
import { Input } from "../atoms/Input";
import type { FacetGroup } from "../hooks/use-catalog";
import { useLocale } from "../i18n";

type Props = {
  groups: readonly FacetGroup[];
  onToggle: (facet: string, value: string) => void;
};

/** Checkboxes by group, with counts. Takes the groups of useCatalog. */
export function FacetFilters({ groups, onToggle }: Props) {
  const { system, number, code } = useLocale();
  const id = useId();
  const [find, setFind] = useState("");
  const wanted = find.trim().toLocaleLowerCase(code);
  const long = groups.reduce((sum, g) => sum + g.options.length, 0) > 10;
  return (
    <div className="space-y-3 text-xs">
      {long && (
        <Input
          aria-label={system.market.findFilter}
          placeholder={system.market.findFilter}
          value={find}
          onChange={(event) => setFind(event.target.value)}
        />
      )}
      {groups.map((group) => {
        const options = group.options.filter((option) =>
          option.value.toLocaleLowerCase(code).includes(wanted),
        );
        if (!options.length) return null;
        return (
          <details key={group.id} open className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-1 py-1 font-semibold">
              {group.title}
              <ChevronDown
                size={14}
                aria-hidden="true"
                className="text-muted group-open:rotate-180"
              />
            </summary>
            <ul>
              {options.map((option) => {
                const box = `${id}${group.id}-${option.value}`;
                // Nothing would be found, but a checked one can be unchecked.
                const useless = !option.count && !option.checked;
                return (
                  <li
                    key={option.value}
                    className={`flex items-center gap-1.5 ${useless ? "opacity-40" : ""}`}
                  >
                    <Checkbox
                      id={box}
                      label={option.value}
                      checked={option.checked}
                      disabled={useless}
                      onChange={() => onToggle(group.id, option.value)}
                    />
                    <label htmlFor={box} className="min-w-0 flex-1 py-1">
                      {option.value}
                    </label>
                    <span className="text-muted tabular-nums">
                      {number(option.count)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

/** What is checked now, each removable, above the results. */
export function ActiveFilters({
  groups,
  onToggle,
  onReset,
}: Props & { onReset: () => void }) {
  const { system } = useLocale();
  const checked = groups.flatMap((group) =>
    group.options
      .filter((option) => option.checked)
      .map((option) => ({ group: group.id, value: option.value })),
  );
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {checked.map(({ group, value }) => (
        <button
          key={group + value}
          type="button"
          aria-label={system.market.remove(value)}
          className="flex h-6 items-center gap-1 rounded-full bg-line pr-1.5 pl-2.5"
          onClick={() => onToggle(group, value)}
        >
          {value}
          <X size={12} aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        className="h-6 rounded-md px-1.5 font-medium text-leaf hover:underline"
        onClick={onReset}
      >
        {system.market.reset}
      </button>
    </div>
  );
}
