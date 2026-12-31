import type { ReactNode } from "react";

export type Detail = {
  /** Without it the value stands alone, as in a list of what is supported. */
  label?: string;
  value: ReactNode;
  icon?: ReactNode;
};

/** A titled list of facts beside the main text. */
export function DetailList({
  title,
  items,
}: {
  title: string;
  items: readonly Detail[];
}) {
  return (
    <section className="text-xs">
      <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={item.label ?? i} className="flex items-start gap-1.5">
            {item.icon}
            <p>
              {item.label && (
                <span className="text-muted">{item.label}: </span>
              )}
              {item.value}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
