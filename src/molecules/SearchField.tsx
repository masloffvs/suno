import { Search, X } from "lucide-react";
import { Input } from "../atoms/Input";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";
export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { system } = useLocale();
  return (
    <div className="relative min-w-0">
      <Search
        size={14}
        className="pointer-events-none absolute top-2 left-2 text-muted"
      />
      <Input
        aria-label={label}
        placeholder={label}
        className="pr-8 pl-7"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onChange("");
        }}
      />
      {value && (
        <div className="absolute top-0.5 right-0.5">
          <IconButton label={system.search.clear} onClick={() => onChange("")}>
            <X size={14} />
          </IconButton>
        </div>
      )}
    </div>
  );
}
