import { useId, type ReactNode } from "react";

/**
 * A titled block inside a panel or a widget. It has no surface of its own:
 * cards inside cards only add frames.
 */
export function Section({
  title,
  extra,
  children,
}: {
  title: string;
  /** At the other end of the title line, such as a total. */
  extra?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col px-1"
    >
      <header className="mb-2 flex items-baseline justify-between gap-3">
        <h3 id={id} className="truncate text-xs font-semibold">
          {title}
        </h3>
        {extra != null && (
          <span className="text-xs whitespace-nowrap text-muted tabular-nums">
            {extra}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}
