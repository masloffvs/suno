import type { ReactNode } from "react";

export const cardTones = {
  plain: "bg-panel text-ink",
  bright: "bg-accent text-forest",
  dark: "bg-forest text-white",
};
export type MetricCardProps = {
  label: ReactNode;
  value: ReactNode;
  children: ReactNode;
  tone?: keyof typeof cardTones;
};

/** Label, number and graphic: the part a card keeps when it expands. */
export function MetricFace({
  id,
  label,
  value,
  children,
}: Omit<MetricCardProps, "tone"> & { id?: string }) {
  return (
    <>
      <div data-morph className="mr-auto min-w-0">
        <h2 id={id} className="text-xs font-medium opacity-85">
          {label}
        </h2>
        <p className="mt-1 text-2xl leading-none font-medium tracking-tight tabular-nums">
          {value}
        </p>
      </div>
      <div data-morph aria-hidden="true" className="shrink-0">
        {children}
      </div>
    </>
  );
}

export function MetricCard({ tone = "plain", ...face }: MetricCardProps) {
  return (
    <section
      className={`card-surface flex min-w-0 items-center gap-1 overflow-hidden px-4 py-3 ${cardTones[tone]}`}
    >
      <MetricFace {...face} />
    </section>
  );
}
