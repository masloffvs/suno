import { useId, type ReactNode } from "react";

/** Settings that belong together: a card of rows with lines between them. */
export function SettingsGroup({
  title,
  description,
  tone,
  footer,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** For actions that lose something for good. */
  tone?: "danger";
  footer?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const danger = tone === "danger";
  return (
    <section
      aria-labelledby={id}
      className={`@container card-surface overflow-hidden bg-panel ${danger ? "border border-danger/40" : ""}`}
    >
      <header className="px-4 pt-3 pb-2">
        <h2
          id={id}
          className={`text-[13px] font-semibold ${danger ? "text-danger" : ""}`}
        >
          {title}
        </h2>
        {description && <p className="text-xs text-muted">{description}</p>}
      </header>
      <div className="divide-y divide-line px-4 pb-1">{children}</div>
      {footer && (
        <footer className="border-t border-line px-4 py-2.5 text-xs text-muted">
          {footer}
        </footer>
      )}
    </section>
  );
}
