import type { ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Button, SelectionBar, type Selection } from "../src";
import type { Row } from "./rows";

const number = new Intl.NumberFormat("ru-RU");

export function CampaignSelection({
  rows,
  selection,
  note,
  onSetActive,
}: {
  rows: Row[];
  selection: Selection<number>;
  note?: ReactNode;
  onSetActive: (ids: ReadonlySet<number>, active: boolean) => void;
}) {
  const picked = rows.filter((row) => selection.selected.has(row.id));
  const clicks = picked.reduce((sum, row) => sum + row.clicks, 0);
  return (
    <SelectionBar
      count={picked.length}
      onClear={selection.clear}
      note={
        <>
          <span className="text-muted tabular-nums">
            Кликов: {number.format(clicks)}
          </span>
          {note}
        </>
      }
    >
      <Button
        disabled={picked.every((row) => row.active)}
        onClick={() => onSetActive(selection.selected, true)}
      >
        <Play size={12} />
        Запустить
      </Button>
      <Button
        tone="secondary"
        disabled={picked.every((row) => !row.active)}
        onClick={() => onSetActive(selection.selected, false)}
      >
        <Pause size={12} />
        На паузу
      </Button>
    </SelectionBar>
  );
}
