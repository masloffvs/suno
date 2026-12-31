import { Check } from "lucide-react";

/** Where one is in a form of several stages; passed ones can be reopened. */
export function Steps({
  label,
  steps,
  current,
  onSelect,
}: {
  label: string;
  steps: readonly string[];
  /** Index of the stage now open. */
  current: number;
  onSelect: (index: number) => void;
}) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-2 text-xs">
        {steps.map((step, i) => (
          <li key={step} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-6 bg-line" />}
            <button
              type="button"
              disabled={i > current}
              aria-current={i === current ? "step" : undefined}
              onClick={() => onSelect(i)}
              className="flex items-center gap-1.5 rounded-full py-0.5 pr-2 text-muted aria-[current=step]:font-medium aria-[current=step]:text-ink"
            >
              <span
                aria-hidden="true"
                className={`grid size-5 place-items-center rounded-full ${i <= current ? "bg-accent text-forest" : "bg-line"}`}
              >
                {i < current ? <Check size={12} strokeWidth={3} /> : i + 1}
              </span>
              {step}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
