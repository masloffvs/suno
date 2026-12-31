import { useLocale } from "../i18n";
import type { HealthState } from "./health";
import { healthLooks } from "./health-look";

/**
 * Whether something is alive, small enough for a row or a header. The shape of
 * the icon and the word say it, not the colour alone.
 */
export function HealthStatus({
  state,
  name,
  label,
  compact = false,
  pill = false,
}: {
  state: HealthState;
  /** What the state is of, when the text around does not say it. Read out. */
  name?: string;
  /** Instead of the kit's word for the state. */
  label?: string;
  /** The icon alone; the words become its accessible name. */
  compact?: boolean;
  /** On a dim tinted surface, for a header. */
  pill?: boolean;
}) {
  const { system } = useLocale();
  const { Icon, text, tint } = healthLooks[state];
  const word = label ?? system.health.states[state];
  const full = name ? `${name}: ${word}` : word;
  if (compact)
    return (
      <span
        role="img"
        aria-label={full}
        title={full}
        className={`inline-grid shrink-0 place-items-center ${text}`}
      >
        <Icon size={14} aria-hidden="true" />
      </span>
    );
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 text-xs whitespace-nowrap ${pill ? `rounded-full px-2 py-0.5 ${tint}` : ""}`}
    >
      <Icon size={14} aria-hidden="true" className={`shrink-0 ${text}`} />
      {name && <span className="sr-only">{name}: </span>}
      <span className="truncate">{word}</span>
    </span>
  );
}
