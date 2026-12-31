import type { ReactNode } from "react";

export function Panel({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col overflow-hidden card-surface bg-panel pb-1">
      <h2 className="flex h-9 items-center gap-1.5 px-4 text-[13px] font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
