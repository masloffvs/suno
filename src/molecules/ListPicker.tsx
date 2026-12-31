import { useId, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { useLocale } from "../i18n";
import { SearchField } from "./SearchField";

export type PickerItem<Id extends string = string> = {
  id: Id;
  title: string;
  description?: string;
  /** Items with the same group stand together under it. */
  group?: string;
  /** A picture before the title. */
  art?: ReactNode;
  disabled?: boolean;
};

/**
 * Pick one of a list, with search. Plain radio buttons underneath, so arrows
 * move the choice.
 */
export function ListPicker<Id extends string>({
  label,
  items,
  value,
  onChange,
  searchable = items.length > 6,
}: {
  label: string;
  items: readonly PickerItem<Id>[];
  value: Id | null;
  onChange: (id: Id) => void;
  searchable?: boolean;
}) {
  const { system, code } = useLocale();
  const name = useId();
  const [query, setQuery] = useState("");
  const words = query.toLocaleLowerCase(code).split(/\s+/).filter(Boolean);
  const found = items.filter((item) => {
    const text = [item.id, item.title, item.description, item.group]
      .join(" ")
      .toLocaleLowerCase(code);
    return words.every((word) => text.includes(word));
  });
  const groups = [...new Set(found.map((item) => item.group))];

  return (
    <div className="space-y-2 text-xs">
      {searchable && (
        <SearchField
          label={system.picker.search}
          value={query}
          onChange={setQuery}
        />
      )}
      <div role="radiogroup" aria-label={label} className="space-y-2">
        {groups.map((group) => (
          <div key={group ?? ""}>
            {group && <p className="px-2 py-1 text-muted">{group}</p>}
            {found
              .filter((item) => item.group === group)
              .map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl p-1.5 hover:bg-line/50 has-checked:bg-line has-focus-visible:shadow-[0_0_0_3px_var(--color-leaf)] has-disabled:cursor-default has-disabled:opacity-40"
                >
                  <input
                    type="radio"
                    name={name}
                    value={item.id}
                    checked={item.id === value}
                    disabled={item.disabled}
                    onChange={() => onChange(item.id)}
                    className="peer sr-only"
                  />
                  {item.art && (
                    <span className="w-14 shrink-0 [&>*]:w-full">
                      {item.art}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">
                      {item.title}
                    </span>
                    {item.description && (
                      <span className="block truncate text-muted">
                        {item.description}
                      </span>
                    )}
                  </span>
                  <Check
                    size={16}
                    aria-hidden="true"
                    className="invisible mr-1 shrink-0 text-leaf peer-checked:visible"
                  />
                </label>
              ))}
          </div>
        ))}
      </div>
      <p role="status" className="px-2 text-muted empty:hidden">
        {!found.length && system.picker.nothing}
      </p>
    </div>
  );
}
