import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";

/**
 * Stays at the bottom of the screen while there are unsaved changes. Use it
 * for typed values; a switch should apply at once.
 */
export function SaveBar({
  dirty,
  busy = false,
  error,
  onSave,
  onReset,
}: {
  dirty: boolean;
  busy?: boolean;
  /** Why saving failed. */
  error?: string;
  onSave: () => void;
  onReset: () => void;
}) {
  const { system } = useLocale();
  const text = system.settings;
  return (
    // Always there: a live region is only heard if it existed before.
    <div role="status" className="sticky bottom-3 z-10 empty:hidden">
      {dirty && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel px-4 py-2 text-xs shadow-lg">
          <p className={`mr-auto ${error ? "text-danger" : ""}`}>
            {error || text.unsaved}
          </p>
          <Button tone="secondary" disabled={busy} onClick={onReset}>
            {text.reset}
          </Button>
          <Button disabled={busy} onClick={onSave}>
            {busy ? text.saving : text.save}
          </Button>
        </div>
      )}
    </div>
  );
}
