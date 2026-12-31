import { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import { Badge, Button, Drawer, ProgressRing } from "../src";
import type { Row } from "./rows";

type Props = {
  id: string;
  open: boolean;
  onClose: () => void;
  row: Row;
  rows: Row[];
  dirty: boolean;
  onEdit: (row: Row) => void;
};
export function CampaignDrawer({
  id,
  open,
  onClose,
  row,
  rows,
  dirty,
  onEdit,
}: Props) {
  const { total, rank } = useMemo(
    () => ({
      total: rows.reduce((sum, r) => sum + r.clicks, 0),
      rank: 1 + rows.filter((r) => r.clicks > row.clicks).length,
    }),
    [row, rows],
  );
  const share = total ? row.clicks / total : 0;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      id={id}
      title={"Кампания №" + row.id}
      footer={
        <>
          {dirty && (
            <p className="mb-2 text-xs text-muted">
              Сначала сохрани или отмени правки в редакторе.
            </p>
          )}
          <Button
            disabled={dirty}
            className="w-full"
            onClick={() => {
              onClose();
              onEdit(row);
            }}
          >
            Открыть в редакторе
            <ArrowUpRight size={14} />
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Badge active={row.active}>
            {row.active ? "Активна" : "На паузе"}
          </Badge>
          <h3 className="mt-2 text-xl font-medium wrap-anywhere">{row.name}</h3>
        </div>
        <div className="card-surface flex items-center justify-between bg-accent p-4 text-forest">
          <div>
            <p className="text-xs">Клики</p>
            <p className="text-3xl font-semibold tabular-nums">
              {row.clicks.toLocaleString("ru-RU")}
            </p>
          </div>
          <ProgressRing fraction={share} />
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-3 text-xs tabular-nums">
          <dt className="text-muted">Цель</dt>
          <dd className="text-right">{row.goal}</dd>
          <dt className="text-muted">Доля всех кликов</dt>
          <dd className="text-right">
            {share.toLocaleString("ru-RU", {
              style: "percent",
              maximumFractionDigits: 1,
            })}
          </dd>
          <dt className="text-muted">Место по кликам</dt>
          <dd className="text-right">
            {rank} из {rows.length}
          </dd>
        </dl>
      </div>
    </Drawer>
  );
}
