import type { ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

/** Bulk actions for whatever is selected; renders nothing when nothing is. */
export function SelectionBar({
  count,
  note,
  onClear,
  children,
}: {
  count: number;
  note?: ReactNode;
  onClear: () => void;
  children?: ReactNode;
}) {
  const { system, number } = useLocale();
  if (!count) return null;
  return (
    <div className="mx-3 my-1.5 flex flex-wrap items-center gap-2 rounded-xl bg-accent/25 py-1 pr-1 pl-3 text-xs">
      <span aria-live="polite" className="font-medium text-leaf">
        {system.selection.count(number(count))}
      </span>
      {note}
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {children}
        <IconButton label={system.selection.clear} onClick={onClear}>
          <X size={14} />
        </IconButton>
      </div>
    </div>
  );
}
