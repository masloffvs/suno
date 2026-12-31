import { useId } from "react";
import { Check, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button, FieldRow, Input, Panel, Segments, Switch } from "../src";
import type { Campaign } from "./campaign";

type Props = {
  embedded?: boolean;
  value: Campaign;
  update: (patch: Partial<Campaign>) => void;
  saved: boolean;
  onSave: () => void;
  onCancel: () => void;
};

export function CampaignForm({
  embedded = false,
  value,
  update,
  saved,
  onSave,
  onCancel,
}: Props) {
  const nameId = useId();
  const form = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <FieldRow label="Название" htmlFor={nameId}>
        <Input
          id={nameId}
          required
          maxLength={54}
          value={value.name}
          placeholder="Введите название"
          onChange={(event) => update({ name: event.target.value })}
        />
      </FieldRow>
      <FieldRow label="Цель">
        <Segments
          label="Цель"
          values={["Трафик", "Охват", "Продажи"]}
          value={value.goal}
          onChange={(goal) => update({ goal })}
        />
      </FieldRow>
      <FieldRow label="Активность">
        <Switch
          label="Активная кампания"
          checked={value.active}
          onChange={(active) => update({ active })}
        />
      </FieldRow>
      <div className="flex justify-end gap-1.5 px-3 py-1.5">
        <Button tone="secondary" onClick={onCancel}>
          <RotateCcw size={13} />
          Отменить
        </Button>
        <Button type="submit" disabled={!value.name.trim()}>
          <Check size={14} />
          {saved ? "Сохранено" : "Сохранить"}
        </Button>
      </div>
    </form>
  );
  return embedded ? (
    form
  ) : (
    <Panel title="Настройки кампании" icon={<SlidersHorizontal size={14} />}>
      {form}
    </Panel>
  );
}
