import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { ActionBar, type PageAction } from "../molecules/ActionBar";
import { Tabs, type Tab } from "../molecules/Tabs";

/** Everything about one product: who and what on top, sections below. */
export function ProductPage<Id extends string>({
  onBack,
  notice,
  logo,
  name,
  vendor,
  tagline,
  actions,
  tabsLabel,
  tabs,
  value,
  onChange,
  aside,
}: {
  onBack: () => void;
  /** A condition to read first, usually an Alert. */
  notice?: ReactNode;
  logo: ReactNode;
  name: string;
  vendor: ReactNode;
  tagline?: string;
  actions: readonly PageAction[];
  tabsLabel: string;
  tabs: readonly Tab<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Facts that stay while the sections change. */
  aside?: ReactNode;
}) {
  const { system } = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);
  // It replaces the list: start from the top, and say where we are.
  useEffect(() => {
    heading.current!.focus({ preventScroll: true });
    heading.current!.closest("article")!.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <article className="@container mx-auto w-full max-w-5xl scroll-mt-14 space-y-4">
      <Button tone="secondary" onClick={onBack}>
        <ArrowLeft size={13} />
        {system.market.back}
      </Button>
      {notice}
      <header className="flex flex-col gap-4 px-1 @lg:flex-row">
        {logo}
        <div className="min-w-0 space-y-1.5">
          <h2
            ref={heading}
            tabIndex={-1}
            className="text-2xl font-medium tracking-tight focus-visible:shadow-none"
          >
            {name}
          </h2>
          <p className="text-xs">{vendor}</p>
          {tagline && <p className="text-[13px] text-muted">{tagline}</p>}
          <div className="pt-2">
            <ActionBar actions={actions} />
          </div>
        </div>
      </header>
      <div className="flex flex-col gap-6 @2xl:flex-row">
        <div className="min-w-0 flex-1">
          <Tabs
            label={tabsLabel}
            items={tabs}
            value={value}
            onChange={onChange}
          />
        </div>
        {aside && (
          <aside className="space-y-4 px-1 @2xl:w-60 @2xl:shrink-0 @2xl:pt-3">
            {aside}
          </aside>
        )}
      </div>
    </article>
  );
}
