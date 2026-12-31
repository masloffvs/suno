import { useId } from "react";
import { TriangleAlert } from "lucide-react";
import { useLocale } from "../i18n";

export type Meter = {
  label: string;
  value: number;
  max: number;
  /** Shown at the end of the line; the percentage by default. */
  text?: string;
  /** Draws attention to a line that needs it. */
  tone?: "warning" | "danger";
};

const tones = {
  normal: { bar: "bg-leaf", text: "text-muted" },
  warning: { bar: "bg-warning", text: "text-warning" },
  danger: { bar: "bg-danger", text: "text-danger" },
};

/** How full each of several things is: a line of text over a bar. */
export function Meters({ items }: { items: readonly Meter[] }) {
  const { number } = useLocale();
  const id = useId();
  return (
    <ul className="space-y-2 text-xs">
      {items.map((item, i) => {
        const share =
          item.max > 0 ? Math.min(1, Math.max(0, item.value / item.max)) : 0;
        const text = item.text ?? number(share, { style: "percent" });
        const tone = tones[item.tone ?? "normal"];
        return (
          <li key={item.label}>
            <div className="flex justify-between gap-3">
              <span id={id + i} className="truncate">
                {item.label}
              </span>
              <span
                className={`flex items-center gap-1 whitespace-nowrap tabular-nums ${tone.text}`}
              >
                {/* A shape as well as a colour. */}
                {item.tone && <TriangleAlert size={12} aria-hidden="true" />}
                {text}
              </span>
            </div>
            <div
              role="meter"
              aria-labelledby={id + i}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(share * 100)}
              aria-valuetext={text}
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"
            >
              {share > 0 && (
                <div
                  className={`h-full min-w-0.5 rounded-full ${tone.bar}`}
                  style={{ width: share * 100 + "%" }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
