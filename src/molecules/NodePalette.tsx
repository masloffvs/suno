import { useState, type CSSProperties } from "react";
import { Glass } from "../atoms/Glass";
import { Input } from "../atoms/Input";
import type { NodeKind } from "../atoms/node-kinds";
import { useLocale } from "../i18n";

/** Searchable list of nodes to add. Closes on Escape or when focus leaves. */
export function NodePalette({
  kinds,
  onPick,
  onClose,
  style,
}: {
  kinds: NodeKind[];
  onPick: (kind: NodeKind) => void;
  onClose: () => void;
  style?: CSSProperties;
}) {
  const [query, setQuery] = useState("");
  const { system } = useLocale();
  const needle = query.trim().toLowerCase();
  const found = kinds.filter((kind) =>
    (kind.title + " " + kind.group).toLowerCase().includes(needle),
  );
  const groups = [...new Set(found.map((kind) => kind.group))];
  return (
    <div
      role="dialog"
      aria-label={system.nodes.add}
      className="absolute z-10 w-56"
      style={style}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onClose();
      }}
    >
      <Glass className="rounded-2xl p-1.5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (found[0]) onPick(found[0]);
          }}
        >
          <Input
            autoFocus
            aria-label={system.nodes.find}
            placeholder={system.nodes.find}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
        <div tabIndex={-1} className="mt-1 max-h-72 overflow-y-auto">
          {groups.map((group) => (
            <div key={group} role="group" aria-label={group}>
              <p className="px-2 pt-1.5 pb-0.5 text-[11px] text-muted">
                {group}
              </p>
              {found
                .filter((kind) => kind.group === group)
                .map((kind) => (
                  <button
                    key={kind.type}
                    type="button"
                    className="flex h-7 w-full items-center gap-2 rounded-[10px] px-2 text-left text-xs hover:bg-ink/10 focus-visible:bg-ink/10 focus-visible:shadow-none"
                    onClick={() => onPick(kind)}
                  >
                    {kind.icon}
                    {kind.title}
                  </button>
                ))}
            </div>
          ))}
          {!found.length && (
            <p className="px-2 py-3 text-xs text-muted">{system.nodes.empty}</p>
          )}
        </div>
      </Glass>
    </div>
  );
}
