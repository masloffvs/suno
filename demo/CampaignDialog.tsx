import { useState } from "react";
import { Button, DialogActions, Modal } from "../src";
import { CampaignForm } from "./CampaignForm";
import type { Row } from "./rows";

export function CampaignDialog({
  value,
  onSave,
}: {
  value: Row;
  onSave: (row: Row) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  function dismiss() {
    if (
      draft.name !== value.name ||
      draft.goal !== value.goal ||
      draft.active !== value.active
    )
      setConfirm(true);
    else setOpen(false);
  }
  return (
    <>
      <Button
        onClick={() => {
          setDraft(value);
          setOpen(true);
        }}
      >
        Изменить кампанию
      </Button>
      <Modal open={open} title={"Кампания №" + draft.id} onClose={dismiss}>
        <CampaignForm
          embedded
          value={draft}
          saved={false}
          update={(patch) => setDraft({ ...draft, ...patch })}
          onSave={() => {
            onSave(draft);
            setOpen(false);
          }}
          onCancel={dismiss}
        />
      </Modal>
      <Modal
        open={confirm}
        title="Отменить изменения?"
        onClose={() => setConfirm(false)}
      >
        <p className="px-3 py-2 text-xs text-muted">
          Правки в этом окне будут потеряны.
        </p>
        <DialogActions>
          <Button
            tone="secondary"
            onClick={() => {
              setConfirm(false);
              setOpen(false);
            }}
          >
            Сбросить
          </Button>
          <Button onClick={() => setConfirm(false)}>Продолжить правку</Button>
        </DialogActions>
      </Modal>
    </>
  );
}
