import { seriesColor } from "./chart";

export type Share = {
  label: string;
  value: number;
  /** What the legend says about it. */
  text: string;
  color?: string;
};

/**
 * What a whole consists of: one bar with a legend. Unlike a bar per part, a
 * tiny part costs a line of text and not an empty track.
 */
export function ShareBar({
  items,
  total,
  empty,
  legend = Infinity,
}: {
  items: readonly Share[];
  total: number;
  /** Names the part of the bar left unfilled, such as free space. */
  empty?: { label: string; text: string };
  /** How many lines the legend may have; the largest parts get them. */
  legend?: number;
}) {
  const parts = items
    .filter((item) => item.value > 0)
    .map((item, i) => ({
      ...item,
      color: item.color ?? seriesColor(i, items.length),
    }));
  const line = "flex min-w-0 items-center gap-2";
  const all = parts.length + (empty ? 1 : 0);
  const listed =
    all <= legend
      ? parts
      : [...parts].sort((a, b) => b.value - a.value).slice(0, legend);
  return (
    <div className="text-xs">
      {/* The legend says all of it in words. */}
      <div
        aria-hidden="true"
        className="flex h-3 gap-px overflow-hidden rounded-full bg-line"
      >
        {parts.map((part) => (
          <span
            key={part.label}
            title={`${part.label}: ${part.text}`}
            className="min-w-0.5"
            style={{
              width: (total > 0 ? (part.value / total) * 100 : 0) + "%",
              background: part.color,
            }}
          />
        ))}
      </div>
      {legend > 0 && (
      <ul className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-x-5 gap-y-1">
        {listed.map((part) => (
          <li key={part.label} className={line}>
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-sm"
              style={{ background: part.color }}
            />
            <span className="mr-auto truncate">{part.label}</span>
            <span className="whitespace-nowrap text-muted tabular-nums">
              {part.text}
            </span>
          </li>
        ))}
        {empty && all <= legend && (
          <li className={line}>
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-sm bg-line"
            />
            <span className="mr-auto truncate">{empty.label}</span>
            <span className="whitespace-nowrap text-muted tabular-nums">
              {empty.text}
            </span>
          </li>
        )}
      </ul>
      )}
    </div>
  );
}
