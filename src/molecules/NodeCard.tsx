import type { ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export function NodeCard({
  title,
  icon,
  selected,
  width = 220,
  onRemove,
  children,
}: {
  title: string;
  icon: ReactNode;
  selected: boolean;
  width?: number;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { system } = useLocale();
  return (
    <section
      aria-label={title}
      data-selected={selected}
      className="suno-node bg-panel pb-2 text-ink"
      style={{ width }}
    >
      <header className="flex h-9 items-center gap-1.5 pr-1.5 pl-3 text-xs font-semibold">
        <span className="text-muted">{icon}</span>
        <h3 className="mr-auto truncate">{title}</h3>
        <span className="suno-node-remove nodrag">
          <IconButton label={system.nodes.remove(title)} onClick={onRemove}>
            <X size={13} />
          </IconButton>
        </span>
      </header>
      {children}
    </section>
  );
}
