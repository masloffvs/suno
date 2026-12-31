import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../atoms/Button";
import { DialogActions } from "../atoms/DialogActions";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";
import { Modal } from "./Modal";

/** Asks before something is lost for good. */
export function ConfirmDialog({
  open,
  title,
  confirm,
  phrase,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  /** The words on the button: name the action, not "OK". */
  confirm: string;
  /** When given, it has to be typed, such as the name of what is deleted. */
  phrase?: string;
  onConfirm: () => void;
  onClose: () => void;
  /** What exactly will be lost. */
  children: ReactNode;
}) {
  const { system } = useLocale();
  const text = system.settings;
  const [typed, setTyped] = useState("");
  const ready = !phrase || typed.trim() === phrase;
  const field = useRef<HTMLInputElement>(null);
  // Runs after the dialog has opened, so the phrase can be typed at once.
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  function close() {
    setTyped("");
    onClose();
  }
  return (
    <Modal open={open} title={title} onClose={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          onConfirm();
          close();
        }}
      >
        <div className="space-y-3 px-3 text-xs">
          <div>{children}</div>
          {phrase && (
            <label className="grid gap-1.5">
              {text.typeToConfirm(phrase)}
              <Input
                ref={field}
                value={typed}
                autoComplete="off"
                onChange={(event) => setTyped(event.target.value)}
              />
            </label>
          )}
        </div>
        <DialogActions>
          <Button tone="secondary" onClick={close}>
            {text.cancel}
          </Button>
          <Button type="submit" tone="danger" disabled={!ready}>
            {confirm}
          </Button>
        </DialogActions>
      </form>
    </Modal>
  );
}
