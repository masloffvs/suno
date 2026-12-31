import type { ReactNode } from "react";

export type SettingsSection<Id extends string = string> = {
  id: Id;
  label: string;
  icon?: ReactNode;
  /** Puts a dot by the name: there is something unsaved inside. */
  marked?: boolean;
  content: ReactNode;
};

/**
 * Settings by sections: a column of names beside the open section, or rows
 * above it when narrow. Closed sections stay mounted, so drafts survive.
 */
export function SettingsLayout<Id extends string>({
  label,
  sections,
  value,
  onChange,
}: {
  /** Accessible name of the list of sections. */
  label: string;
  sections: readonly SettingsSection<Id>[];
  value: Id;
  onChange: (id: Id) => void;
}) {
  return (
    <div className="@container mx-auto w-full max-w-4xl">
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-start">
        <nav
          aria-label={label}
          className="flex flex-wrap gap-1 @2xl:sticky @2xl:top-12 @2xl:w-44 @2xl:shrink-0 @2xl:flex-col @2xl:flex-nowrap"
        >
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              aria-current={section.id === value ? "page" : undefined}
              onClick={() => onChange(section.id)}
              className="flex h-8 shrink-0 items-center gap-2 rounded-[10px] px-2.5 text-xs whitespace-nowrap text-muted hover:bg-line hover:text-ink aria-[current=page]:bg-panel aria-[current=page]:font-medium aria-[current=page]:text-ink"
            >
              {section.icon}
              {section.label}
              {section.marked && (
                <span
                  aria-hidden="true"
                  className="ml-auto size-1.5 rounded-full bg-warning"
                />
              )}
            </button>
          ))}
        </nav>
        {sections.map((section) => (
          <div
            key={section.id}
            hidden={section.id !== value}
            className="min-w-0 flex-1 space-y-3"
          >
            {section.content}
          </div>
        ))}
      </div>
    </div>
  );
}
