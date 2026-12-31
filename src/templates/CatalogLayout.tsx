import { useId, useState, type ReactNode } from "react";
import { ListFilter } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";

/**
 * A catalog: a hero over two columns, filters and results. When narrow the
 * filters fold behind a button.
 */
export function CatalogLayout({
  hero,
  links,
  filters,
  children,
}: {
  hero?: ReactNode;
  /** Above the filters, such as "Your products". */
  links?: ReactNode;
  filters: ReactNode;
  children: ReactNode;
}) {
  const { system } = useLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="@container mx-auto w-full max-w-6xl space-y-4">
      {hero}
      <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-start">
        <aside className="space-y-2 @2xl:w-48 @2xl:shrink-0">
          {links}
          <Button
            tone="secondary"
            className="@2xl:hidden!"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            <ListFilter size={13} />
            {system.market.filters}
          </Button>
          <div id={id} className={open ? "" : "hidden @2xl:block"}>
            {filters}
          </div>
        </aside>
        <div className="min-w-0 flex-1 space-y-5">{children}</div>
      </div>
    </div>
  );
}
