import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";

/**
 * The head of a catalog: a flat block with a hint of the accent colour, what it
 * is and one big search.
 */
export function CatalogHero({
  title,
  subtitle,
  query,
  onQueryChange,
  searchLabel,
  background,
  children,
}: {
  title: string;
  subtitle?: string;
  query: string;
  onQueryChange: (query: string) => void;
  searchLabel: string;
  /** A decoration behind it all, such as a canvas. */
  background?: ReactNode;
  /** Under the search, such as a shortcut to a category. */
  children?: ReactNode;
}) {
  const { system } = useLocale();
  return (
    <header className="card-surface relative overflow-hidden bg-[color-mix(in_srgb,var(--color-accent)_6%,var(--color-panel))] px-6 py-14">
      {background && (
        <div aria-hidden="true" className="absolute inset-0 select-none">
          {background}
        </div>
      )}
      <div className="relative grid justify-items-center gap-4 text-center">
        <div>
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
        </div>
        <div className="relative w-full max-w-md text-left">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3.5 text-muted"
          />
          <Input
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={query}
            className="h-10! rounded-full! bg-panel! pr-10 pl-10 text-[13px]!"
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onQueryChange("");
            }}
          />
          {query && (
            <div className="absolute top-2 right-2">
              <IconButton
                label={system.search.clear}
                onClick={() => onQueryChange("")}
              >
                <X size={14} />
              </IconButton>
            </div>
          )}
        </div>
        {children}
      </div>
    </header>
  );
}
