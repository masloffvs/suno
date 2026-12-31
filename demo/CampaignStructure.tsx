import { useMemo } from "react";
import { FolderTree, Megaphone, Target } from "lucide-react";
import { Panel, Tree, type Selection, type TreeNode } from "../src";
import { CampaignSelection } from "./CampaignSelection";
import type { Row } from "./rows";

const number = new Intl.NumberFormat("ru-RU");
type Id = string | number;

const sum = (rows: Row[]) =>
  number.format(rows.reduce((total, row) => total + row.clicks, 0));

/** Goal → status → campaign. */
function toTree(rows: Row[]): TreeNode<Id>[] {
  const goals = [...new Set(rows.map((row) => row.goal))].sort((a, b) =>
    a.localeCompare(b, "ru"),
  );
  return goals.map((goal) => {
    const inGoal = rows.filter((row) => row.goal === goal);
    return {
      id: goal,
      label: goal,
      icon: <Target size={13} className="shrink-0 text-leaf" />,
      meta: `${inGoal.length} · ${sum(inGoal)}`,
      children: [true, false].flatMap((active) => {
        const group = inGoal.filter((row) => row.active === active);
        if (!group.length) return [];
        return {
          id: goal + "/" + active,
          label: active ? "Активные" : "На паузе",
          meta: `${group.length} · ${sum(group)}`,
          children: group.map((row) => ({
            id: row.id,
            label: row.name,
            icon: <Megaphone size={13} className="shrink-0 text-muted" />,
            meta: number.format(row.clicks),
          })),
        };
      }),
    };
  });
}

export function CampaignStructure({
  rows,
  selection,
  dirty,
  onEdit,
  onSetActive,
}: {
  rows: Row[];
  selection: Selection<number>;
  dirty: boolean;
  onEdit: (row: Row) => void;
  onSetActive: (ids: ReadonlySet<number>, active: boolean) => void;
}) {
  const nodes = useMemo(() => toTree(rows), [rows]);
  return (
    <Panel title="Структура кампаний" icon={<FolderTree size={14} />}>
      <div className="max-h-[60dvh] overflow-y-auto py-1">
        <Tree
          label="Кампании по целям"
          nodes={nodes}
          defaultExpanded={nodes.map((node) => node.id)}
          checked={selection.selected}
          onCheck={(ids, next) => selection.set(ids as number[], next)}
          onAction={(node) => {
            const row = rows.find((item) => item.id === node.id);
            if (row && !dirty) onEdit(row);
          }}
        />
      </div>
      <CampaignSelection
        rows={rows}
        selection={selection}
        onSetActive={onSetActive}
      />
    </Panel>
  );
}
