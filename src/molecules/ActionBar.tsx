import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { ActionMenu, type MenuAction } from "./ActionMenu";

export type PageAction = MenuAction & {
  /** The main thing to do here. Give it to one action. */
  primary?: boolean;
};

/** How many secondary actions stand as buttons when there is room. */
const INLINE = 2;

/**
 * Lays out a set of actions by their weight: the primary one is always a
 * button, a couple of others are buttons while there is room, and the rest,
 * with the dangerous ones, wait in a menu.
 *
 * It measures the nearest `@container`, so put it inside one.
 */
export function ActionBar({ actions }: { actions: readonly PageAction[] }) {
  const { system } = useLocale();
  const primary = actions.filter((action) => action.primary);
  const others = actions.filter((action) => !action.primary);
  const inline = others.filter((a) => a.tone !== "danger").slice(0, INLINE);
  const rest = others.filter((action) => !inline.includes(action));
  return (
    <div className="flex items-center gap-1.5">
      {inline.map((action) => (
        <Button
          key={action.label}
          tone="secondary"
          className="hidden! @xl:inline-flex!"
          disabled={action.disabled}
          onClick={action.onSelect}
        >
          {action.icon}
          {action.label}
        </Button>
      ))}
      {/* Narrow: every other action is in the menu. */}
      {others.length > 0 && (
        <span className="@xl:hidden">
          <ActionMenu label={system.actions.more} actions={others} />
        </span>
      )}
      {rest.length > 0 && (
        <span className="hidden @xl:inline">
          <ActionMenu label={system.actions.more} actions={rest} />
        </span>
      )}
      {primary.map((action) => (
        <Button
          key={action.label}
          title={action.label}
          disabled={action.disabled}
          onClick={action.onSelect}
        >
          {action.icon}
          {/* With an icon the words may leave; they are still read out. */}
          <span className={action.icon ? "sr-only @md:not-sr-only" : ""}>
            {action.label}
          </span>
        </Button>
      ))}
    </div>
  );
}
