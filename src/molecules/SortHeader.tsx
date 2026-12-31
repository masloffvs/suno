import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
export function SortHeader({
  label,
  direction,
  onSort,
  className,
}: {
  label: string;
  direction?: "ascending" | "descending";
  onSort: () => void;
  className?: string;
}) {
  const Icon =
    direction === "ascending"
      ? ArrowUp
      : direction === "descending"
        ? ArrowDown
        : ArrowUpDown;
  return (
    <th scope="col" aria-sort={direction} className={className}>
      <button
        type="button"
        className="inline-flex items-center gap-1 py-1 hover:text-ink"
        onClick={onSort}
      >
        {label}
        <Icon size={12} />
      </button>
    </th>
  );
}
