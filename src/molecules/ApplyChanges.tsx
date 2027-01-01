import { useEffect, useState } from "react";
import { Button } from "../atoms/Button";
import { reasonOf } from "../hooks/use-access-rows";
import { useTickingNow } from "../hooks/use-ticking-now";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";

type Stage =
  | { name: "idle" }
  | { name: "applying" }
  | { name: "waiting"; until: number; error?: string }
  | { name: "done" }
  | { name: "undone" }
  | { name: "failed"; error: string };

/**
 * Applying changes that can cut you off: they stay only if confirmed in time.
 *
 * The server has to keep its own clock and restore the old rules when no
 * confirmation comes: a browser that has been cut off cannot ask for it.
 * Draws nothing while there is nothing to apply or to say.
 */
export function ApplyChanges({
  changes,
  onApply,
  onConfirm,
  onRevert,
  onDiscard,
  seconds = 60,
}: {
  /** How many changes wait to be applied. */
  changes: number;
  onApply: () => unknown;
  /** The new rules are to stay. */
  onConfirm: () => unknown;
  /** Go back now. Also called when the time runs out. */
  onRevert: () => unknown;
  /** Throws the waiting changes away. */
  onDiscard?: () => void;
  /** Time given to confirm; tell your server the same. */
  seconds?: number;
}) {
  const { system } = useLocale();
  const text = system.firewall;
  const [stage, setStage] = useState<Stage>({ name: "idle" });
  const [busy, setBusy] = useState(false);
  const waiting = stage.name === "waiting";
  const now = useTickingNow(waiting ? 1000 : null);
  const left = waiting
    ? Math.min(seconds, Math.max(0, Math.ceil((stage.until - now) / 1000)))
    : 0;

  async function apply() {
    setStage({ name: "applying" });
    // Counted from before the request: the server's clock starts no later.
    const until = Date.now() + seconds * 1000;
    try {
      await onApply();
      setStage({ name: "waiting", until });
    } catch (reason) {
      setStage({
        name: "failed",
        error: reasonOf(reason) || text.applyFailed,
      });
    }
  }
  async function confirm() {
    if (busy || stage.name !== "waiting") return;
    setBusy(true);
    try {
      await onConfirm();
      setStage({ name: "done" });
    } catch (reason) {
      setStage({ ...stage, error: reasonOf(reason) || text.confirmFailed });
    } finally {
      setBusy(false);
    }
  }
  async function revert() {
    setStage({ name: "undone" });
    try {
      await onRevert();
    } catch {
      // The server restores the rules by itself when unconfirmed.
    }
  }

  const expired = waiting && !busy && Date.now() >= stage.until;
  useEffect(() => {
    if (expired) revert();
  }, [expired, now]);

  const discard = onDiscard && (
    <Button
      tone="secondary"
      onClick={() => {
        onDiscard();
        setStage({ name: "idle" });
      }}
    >
      {text.discard}
    </Button>
  );
  const applyButton = (
    <Button onClick={apply} disabled={stage.name === "applying"}>
      {stage.name === "applying" ? text.applying : text.apply}
    </Button>
  );

  if (stage.name === "waiting")
    return (
      <Alert
        tone="warning"
        title={text.confirmTitle}
        actions={
          <>
            <Button onClick={confirm} aria-disabled={busy || undefined}>
              {text.confirm}
            </Button>
            <Button tone="secondary" onClick={revert}>
              {text.revert}
            </Button>
          </>
        }
      >
        {/* The count is not read out every second, only the title once. */}
        <p aria-hidden="true">{text.countdown(left)}</p>
        {stage.error && <p className="text-danger">{stage.error}</p>}
      </Alert>
    );
  if (stage.name === "failed")
    return (
      <Alert
        tone="danger"
        title={stage.error}
        actions={
          <>
            {applyButton}
            {discard}
          </>
        }
      />
    );
  // Said even while the changes still wait: they did not take.
  if (stage.name === "undone")
    return (
      <Alert
        tone="warning"
        title={text.undone}
        actions={
          changes > 0 && (
            <>
              {applyButton}
              {discard}
            </>
          )
        }
        onClose={() => setStage({ name: "idle" })}
      />
    );
  if (changes > 0)
    return (
      <Alert
        tone="info"
        title={text.pending(changes)}
        actions={
          <>
            {applyButton}
            {discard}
          </>
        }
      >
        {text.pendingHelp}
      </Alert>
    );
  if (stage.name === "done")
    return (
      <Alert tone="success" onClose={() => setStage({ name: "idle" })}>
        {text.applied}
      </Alert>
    );
  return null;
}
