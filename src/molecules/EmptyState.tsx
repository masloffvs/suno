import type { ReactNode } from "react";
import { CircleAlert, RotateCw, SearchX } from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";

export type EmptyStateAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  /** The first action is the primary one and the second is not, unless told. */
  tone?: "primary" | "secondary";
  disabled?: boolean;
  /** Under way: presses are ignored, but the focus stays on the button. */
  busy?: boolean;
};

export type EmptyStateSize = "page" | "compact";

const sizes = {
  page: {
    Title: "h2",
    root: "min-h-[min(28rem,70dvh)] gap-4 px-5 py-10",
    tile: "size-14 rounded-2xl [&>svg]:size-6",
    art: "max-w-60",
    title: "text-xl tracking-tight",
    text: "max-w-md text-[13px]",
  },
  compact: {
    Title: "h3",
    root: "gap-2.5 px-4 py-6",
    tile: "size-9 rounded-xl [&>svg]:size-4",
    art: "max-w-28",
    title: "text-[13px]",
    text: "max-w-xs text-xs",
  },
} as const;

/**
 * What stands where there is nothing to show yet: a picture or an icon, a few
 * words and the way out. It has no surface of its own, so it sits in a panel,
 * a tab or right on the page. `page` fills a screen, `compact` a part of one.
 *
 * For a search with no matches and a failed load use NothingFound and
 * LoadFailed, which already have their words.
 */
export function EmptyState({
  title,
  children,
  icon,
  art,
  actions = [],
  size = "page",
  tone,
  role = tone === "danger" ? "alert" : undefined,
}: {
  title: string;
  /** A sentence or two under the title. */
  children?: ReactNode;
  icon?: ReactNode;
  /** A picture, such as DriverArt. It takes the place of the icon. */
  art?: ReactNode;
  /** Up to two; the rest are not shown. */
  actions?: readonly EmptyStateAction[];
  size?: EmptyStateSize;
  /** Something went wrong. */
  tone?: "danger";
  /** Has the words read out when they appear; "alert" for a danger. */
  role?: "status" | "alert";
}) {
  const look = sizes[size];
  const shown = actions.slice(0, 2);
  return (
    <div
      className={`flex w-full min-w-0 flex-col items-center justify-center text-center ${look.root}`}
    >
      {art ? (
        <div className={`w-full [&>*]:h-auto [&>*]:w-full ${look.art}`}>
          {art}
        </div>
      ) : (
        icon && (
          <span
            aria-hidden="true"
            className={`grid shrink-0 place-items-center ${look.tile} ${tone === "danger" ? "bg-danger/12 text-danger" : "bg-leaf/12 text-leaf"}`}
          >
            {icon}
          </span>
        )
      )}
      <div role={role} className="w-full min-w-0 space-y-1 wrap-anywhere">
        <look.Title className={`font-semibold text-balance ${look.title}`}>
          {title}
        </look.Title>
        {children && (
          <div className={`mx-auto text-pretty text-muted ${look.text}`}>
            {children}
          </div>
        )}
      </div>
      {shown.length > 0 && (
        <div className="flex max-w-full flex-wrap justify-center gap-1.5">
          {shown.map((action, index) => (
            <Button
              // By place: a label may change while the action is under way.
              key={index}
              tone={action.tone ?? (index ? "secondary" : "primary")}
              disabled={action.disabled}
              aria-disabled={action.busy || undefined}
              className="max-w-full aria-disabled:cursor-default aria-disabled:opacity-60"
              onClick={action.busy ? undefined : action.onSelect}
            >
              {action.icon}
              <span className="truncate">{action.label}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A search or a filter that matched nothing. */
export function NothingFound({
  query,
  children,
  onReset,
  action,
  size,
}: {
  /** What was looked for; it is repeated back. */
  query?: string;
  /** Instead of the kit's advice. */
  children?: ReactNode;
  /** Offers to clear the search and the filters. */
  onReset?: () => void;
  /** Another way out, such as creating what was looked for. */
  action?: EmptyStateAction;
  size?: EmptyStateSize;
}) {
  const { system } = useLocale();
  const text = system.emptyState;
  const actions: EmptyStateAction[] = action ? [action] : [];
  if (onReset)
    actions.push({
      label: text.reset,
      tone: "secondary",
      onSelect: onReset,
    });
  return (
    <EmptyState
      role="status"
      size={size}
      icon={<SearchX />}
      title={text.nothingFound}
      actions={actions}
    >
      {children ??
        (query?.trim() ? text.noMatches(query.trim()) : text.noFilterMatches)}
    </EmptyState>
  );
}

/** Data that did not arrive, with a way to ask again. */
export function LoadFailed({
  title,
  children,
  details,
  onRetry,
  busy = false,
  action,
  size,
}: {
  title?: string;
  /** Instead of the kit's advice. */
  children?: ReactNode;
  /** What the server or the driver answered, shown as it is. */
  details?: string;
  onRetry: () => void;
  /** A retry is under way. */
  busy?: boolean;
  /** Another way out, such as opening the connection settings. */
  action?: EmptyStateAction;
  size?: EmptyStateSize;
}) {
  const { system } = useLocale();
  const text = system.emptyState;
  const retry: EmptyStateAction = {
    label: busy ? text.retrying : text.retry,
    icon: (
      <RotateCw
        size={13}
        aria-hidden="true"
        className={busy ? "motion-safe:animate-spin" : ""}
      />
    ),
    busy,
    onSelect: onRetry,
  };
  return (
    <EmptyState
      tone="danger"
      size={size}
      icon={<CircleAlert />}
      title={title ?? text.failed}
      actions={action ? [retry, action] : [retry]}
    >
      {children ?? text.failedHelp}
      {details && <p className="mt-2 font-mono text-[11px]">{details}</p>}
    </EmptyState>
  );
}
