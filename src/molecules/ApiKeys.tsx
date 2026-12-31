import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { Dialog } from "../atoms/Dialog";
import { DialogActions } from "../atoms/DialogActions";
import { Input } from "../atoms/Input";
import { reasonOf, useRowTasks, useWide } from "../hooks/use-access-rows";
import { useLocale } from "../i18n";
import { ActionMenu } from "./ActionMenu";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import { DataTable, type Column } from "./DataTable";
import { DialogHeader } from "./DialogHeader";
import { EmptyState } from "./EmptyState";
import { Field } from "./Field";
import { ListPanel } from "./ListPanel";
import { Modal } from "./Modal";

/** What is known about a key afterwards. The key itself is not part of it. */
export type ApiKey = {
  id: string;
  name: string;
  /** The first characters, shown in front of a mask. */
  prefix: string;
  /** In milliseconds. */
  createdAt: number;
  lastUsedAt?: number | null;
};

const closedForm = { open: false, name: "", missing: false, failed: "" };

/**
 * Access keys: what there is, a new one and revoking. The kit makes no keys:
 * `onCreate` asks your server and resolves with the whole key, which is shown
 * once and then forgotten. Update `keys` yourself after either call.
 */
export function ApiKeys({
  keys,
  onCreate,
  onRevoke,
  title,
}: {
  keys: readonly ApiKey[];
  /** Resolves with the full key; a rejection's message is shown. */
  onCreate?: (name: string) => Promise<string>;
  onRevoke?: (id: string) => unknown;
  /** Instead of "API keys". */
  title?: string;
}) {
  const { system, date } = useLocale();
  const text = system.apiKeys;
  const tasks = useRowTasks(keys.map((key) => key.id));
  const wide = useWide(tasks.region, 640);

  const [form, setForm] = useState(closedForm);
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState({ open: false, name: "", secret: "" });
  const [copy, setCopy] = useState<"" | "copied" | "failed">("");
  const [revoking, setRevoking] = useState<{ open: boolean; key?: ApiKey }>({
    open: false,
  });
  const nameField = useRef<HTMLInputElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const secretTitle = useId();
  const secretNote = useId();

  // Both run after their dialog has opened.
  useEffect(() => {
    if (form.open) nameField.current?.focus();
  }, [form.open]);
  useEffect(() => {
    if (shown.open) copyButton.current?.focus();
  }, [shown.open]);

  function startCreating() {
    // A request still under way is shown as it was left.
    setForm(creating ? { ...form, open: true } : { ...closedForm, open: true });
  }
  const closeForm = () => setForm((old) => ({ ...old, open: false }));

  async function create() {
    if (creating || !onCreate) return;
    const name = form.name.trim();
    if (!name) {
      setForm({ ...form, missing: true });
      nameField.current?.focus();
      return;
    }
    setForm({ ...form, failed: "", missing: false });
    setCreating(true);
    try {
      const secret = await onCreate(name);
      // Opens even if the form was closed meanwhile: there is no other chance.
      setForm(closedForm);
      setCopy("");
      setShown({ open: true, name, secret });
    } catch (reason) {
      setForm((old) => ({
        ...old,
        open: true,
        failed: reasonOf(reason) || text.createFailed,
      }));
    } finally {
      setCreating(false);
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(shown.secret);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }
  // The key leaves the state here; it cannot be brought back.
  const forget = () => setShown((old) => ({ ...old, open: false, secret: "" }));

  const day = (time: number) =>
    date(time, { day: "numeric", month: "short", year: "numeric" });
  const masked = (key: ApiKey) => (
    <span className="block truncate font-mono text-muted">
      {key.prefix}
      <span aria-hidden="true">••••••••</span>
    </span>
  );

  const columns: Column<ApiKey>[] = [
    {
      id: "name",
      title: text.name,
      sortBy: (key) => key.name,
      cell: (key) => (
        <div className="min-w-0 py-1">
          <span className="block truncate font-medium" title={key.name}>
            {key.name}
          </span>
          {/* Narrow: the other columns move under the name. */}
          {!wide && (
            <>
              {masked(key)}
              <span className="block text-[11px] text-muted">
                {text.createdOn(day(key.createdAt))}
              </span>
              <span className="block text-[11px] text-muted">
                {key.lastUsedAt
                  ? text.usedOn(day(key.lastUsedAt))
                  : text.neverUsed}
              </span>
            </>
          )}
        </div>
      ),
    },
  ];
  if (wide)
    columns.push(
      { id: "key", title: text.key, width: 190, cell: masked },
      {
        id: "created",
        title: text.created,
        width: 120,
        sortBy: (key) => key.createdAt,
        cell: (key) => day(key.createdAt),
      },
      {
        id: "used",
        title: text.lastUsed,
        width: 140,
        sortBy: (key) => key.lastUsedAt ?? undefined,
        cell: (key) =>
          key.lastUsedAt ? (
            day(key.lastUsedAt)
          ) : (
            <span className="text-muted">{text.never}</span>
          ),
      },
    );
  if (onRevoke)
    columns.push({
      id: "actions",
      title: "",
      width: 56,
      align: "end",
      cell: (key) => (
        <ActionMenu
          label={text.actions(key.name)}
          actions={[
            {
              label: text.revoke,
              icon: <Trash2 size={14} />,
              tone: "danger",
              disabled: tasks.busy.has(key.id),
              onSelect: () => setRevoking({ open: true, key }),
            },
          ]}
        />
      ),
    });

  return (
    <>
      <ListPanel
        title={title ?? text.title}
        count={keys.length}
        actions={
          onCreate
            ? [
                {
                  label: text.create,
                  icon: <Plus size={13} />,
                  primary: true,
                  onSelect: startCreating,
                },
              ]
            : []
        }
      >
        <div ref={tasks.region} tabIndex={-1} className="min-w-0 rounded-[14px]">
          {tasks.failure && (
            <div className="px-3 pb-2">
              <Alert
                tone="danger"
                title={tasks.failure.title}
                onClose={tasks.dismiss}
              >
                {tasks.failure.reason}
              </Alert>
            </div>
          )}
          {keys.length ? (
            <DataTable
              label={title ?? text.title}
              items={keys}
              itemKey={(key) => key.id}
              columns={columns}
              rowBusy={(key) => tasks.busy.has(key.id)}
            />
          ) : (
            <EmptyState size="compact" title={text.empty} icon={<KeyRound />}>
              {text.emptyHelp}
            </EmptyState>
          )}
        </div>
      </ListPanel>

      <Modal open={form.open} title={text.newTitle} onClose={closeForm}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
        >
          <div className="space-y-3 px-3">
            <Field
              label={text.name}
              hint={text.nameHint}
              error={form.missing ? text.nameMissing : ""}
              required
            >
              {(control) => (
                <Input
                  {...control}
                  ref={nameField}
                  value={form.name}
                  readOnly={creating}
                  autoComplete="off"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      name: event.target.value,
                      missing: false,
                    })
                  }
                />
              )}
            </Field>
            {form.failed && <Alert tone="danger">{form.failed}</Alert>}
          </div>
          <DialogActions>
            <Button tone="secondary" disabled={creating} onClick={closeForm}>
              {system.settings.cancel}
            </Button>
            {/* Not disabled while waiting: the focus would be lost. */}
            <Button type="submit" aria-disabled={creating || undefined}>
              {creating ? text.creating : text.create}
            </Button>
          </DialogActions>
        </form>
      </Modal>

      {/* Not a Modal: a stray click or Escape must not lose the key. */}
      <Dialog
        open={shown.open}
        onClose={forget}
        onClick={() => {}}
        onCancel={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
        }}
        aria-labelledby={secretTitle}
        aria-describedby={secretNote}
        className="w-[min(440px,92vw)] max-h-[90dvh]"
      >
        <div className="p-2">
          <DialogHeader id={secretTitle} title={text.ready} onClose={forget} />
          <div className="space-y-2 px-3 text-xs">
            <p id={secretNote}>{text.once}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                readOnly
                aria-label={text.keyOf(shown.name)}
                value={shown.secret}
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 basis-48 font-mono"
                onFocus={(event) => event.target.select()}
              />
              <Button ref={copyButton} tone="secondary" onClick={copySecret}>
                {copy === "copied" ? <Check size={13} /> : <Copy size={13} />}
                {copy === "copied"
                  ? system.settings.copied
                  : system.settings.copy}
              </Button>
            </div>
            <p role="status" className="empty:hidden">
              {copy === "copied" ? (
                <span className="sr-only">{system.settings.copied}</span>
              ) : (
                copy === "failed" && (
                  <span className="text-danger">{text.copyFailed}</span>
                )
              )}
            </p>
          </div>
          <DialogActions>
            <Button onClick={forget}>{text.done}</Button>
          </DialogActions>
        </div>
      </Dialog>

      <ConfirmDialog
        open={revoking.open}
        title={text.revokeTitle}
        confirm={text.revokeConfirm}
        onConfirm={() => {
          const key = revoking.key!;
          tasks.run(
            key.id,
            text.revokeFailed(key.name),
            () => onRevoke!(key.id),
            true,
          );
        }}
        onClose={() => setRevoking((old) => ({ ...old, open: false }))}
      >
        {revoking.key && (
          <p className="wrap-anywhere">{text.revokeText(revoking.key.name)}</p>
        )}
      </ConfirmDialog>
    </>
  );
}
