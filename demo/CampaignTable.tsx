import { CampaignDrawer } from "./CampaignDrawer";
import { useMemo, useState, useId, useEffect } from "react";
import {
  Copy,
  ListFilter,
  PanelRight,
  Pause,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import {
  ActionMenu,
  Checkbox,
  Badge,
  Pagination,
  Panel,
  SearchField,
  Select,
  SortHeader,
  usePagination,
  useRowSelection,
  VirtualTable,
  type Selection,
} from "../src";
import { CampaignSelection } from "./CampaignSelection";
import { selectRows, type Order, type Row } from "./rows";

const number = new Intl.NumberFormat("ru-RU");
export function CampaignTable({
  rows,
  selected,
  dirty,
  selection,
  onEdit,
  onSetActive,
  onDuplicate,
  onRemove,
}: {
  rows: Row[];
  selected: number;
  dirty: boolean;
  selection: Selection<number>;
  onEdit: (row: Row) => void;
  onSetActive: (ids: ReadonlySet<number>, active: boolean) => void;
  onDuplicate: (id: number) => void;
  onRemove: (id: number) => void;
}) {
  /** Rows with a request in flight, and what is happening to each. */
  const [busy, setBusy] = useState<ReadonlyMap<number, string>>(
    () => new Map(),
  );
  function run(ids: ReadonlySet<number>, label: string, done: () => void) {
    const targets = [...ids];
    setBusy(
      (previous) =>
        new Map([...previous, ...targets.map((id) => [id, label] as const)]),
    );
    // Stands in for a server request.
    setTimeout(() => {
      done();
      setBusy((previous) => {
        const next = new Map(previous);
        for (const id of targets) next.delete(id);
        return next;
      });
    }, 1800);
  }
  function setActive(ids: ReadonlySet<number>, active: boolean) {
    const free = new Set([...ids].filter((id) => !busy.has(id)));
    run(free, active ? "Запуск…" : "Пауза…", () => onSetActive(free, active));
  }
  const drawerId = useId();
  const [drawerOpen, setDrawerOpen] = useState(false);
  useEffect(() => {
    if (!drawerOpen) return;
    const close = () => setDrawerOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, [drawerOpen]);
  const [previewId, setPreviewId] = useState(selected);
  const preview = rows.find((row) => row.id === previewId) ?? rows[0];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [order, setOrder] = useState<Order>({
    key: "clicks",
    direction: "descending",
  });
  const visible = useMemo(
    () => selectRows(rows, query, status, order),
    [rows, query, status, order],
  );
  const total = useMemo(
    () => visible.reduce((sum, row) => sum + row.clicks, 0),
    [visible],
  );
  const ids = useMemo(() => visible.map((row) => row.id), [visible]);
  const pages = usePagination(visible);
  const gestures = useRowSelection(selection, ids);
  const checked = selection.selected;
  const onPage = pages.pageItems.filter((row) => checked.has(row.id)).length;
  const matching = visible.filter((row) => checked.has(row.id)).length;
  const hidden = checked.size - matching;
  function sort(key: Order["key"]) {
    pages.setPage(1);
    setOrder({
      key,
      direction:
        order.key === key && order.direction === "ascending"
          ? "descending"
          : "ascending",
    });
  }
  return (
    <Panel title="Кампании" icon={<ListFilter size={14} />}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-1.5">
        <div className="min-w-36 flex-1 sm:max-w-64">
          <SearchField
            label="Поиск по названию, цели или ID"
            value={query}
            onChange={(value) => {
              setQuery(value);
              pages.setPage(1);
            }}
          />
        </div>
        <Select
          aria-label="Статус"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            pages.setPage(1);
          }}
        >
          <option value="all">Все статусы</option>
          <option value="active">Активные</option>
          <option value="paused">На паузе</option>
        </Select>
        <span role="status" className="ml-auto text-xs text-muted">
          {dirty
            ? "Сохрани или отмени изменения для смены кампании"
            : `Найдено: ${visible.length} из ${rows.length}`}
        </span>
      </div>
      <VirtualTable
        {...gestures.container}
        label="Кампании"
        items={pages.pageItems}
        itemKey={(row) => row.id}
        rowBusy={(row) => busy.has(row.id)}
        columns={7}
        minWidth={520}
        empty="Кампаний не найдено"
        header={
          <tr className="bg-paper text-muted">
            <th className="w-10">
              <Checkbox
                label="Выбрать все кампании на странице"
                disabled={!visible.length}
                checked={onPage > 0 && onPage === pages.pageItems.length}
                mixed={onPage > 0 && onPage < pages.pageItems.length}
                onChange={(next) =>
                  selection.set(
                    pages.pageItems.map((row) => row.id),
                    next,
                  )
                }
              />
            </th>
            <th className="w-14">ID</th>
            <SortHeader
              label="Название"
              direction={order.key === "name" ? order.direction : undefined}
              onSort={() => sort("name")}
            />
            <th className="w-20">Цель</th>
            <th className="w-26">Статус</th>
            <SortHeader
              className="w-20"
              label="Клики"
              direction={order.key === "clicks" ? order.direction : undefined}
              onSort={() => sort("clicks")}
            />
            <th className="w-12">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        }
        footer={
          <tr className="bg-panel font-medium">
            <td colSpan={5}>Итого по выборке</td>
            <td>{number.format(total)}</td>
            <td />
          </tr>
        }
        rowProps={(row) => ({
          ...gestures.row(row.id),
          className: checked.has(row.id)
            ? "bg-accent/25"
            : selected === row.id
              ? "bg-accent/10"
              : "hover:bg-paper",
        })}
        row={(row) => (
          <>
            <td
              {...gestures.cell(row.id)}
              className="cursor-pointer select-none [&_label]:pointer-events-none"
            >
              <Checkbox
                label={"Выбрать " + row.name + " " + row.id}
                checked={checked.has(row.id)}
                onChange={(next, shift) =>
                  selection.toggle(row.id, next, shift, ids)
                }
              />
            </td>
            <td className="text-muted">{row.id}</td>
            <td>
              <button
                type="button"
                className="text-left wrap-anywhere font-medium text-leaf enabled:hover:underline disabled:text-muted"
                aria-current={row.id === selected}
                disabled={dirty}
                onClick={() => onEdit(row)}
              >
                {row.name}
              </button>
            </td>
            <td>{row.goal}</td>
            <td>
              {busy.has(row.id) ? (
                <span role="status" className="font-medium text-leaf">
                  {busy.get(row.id)}
                </span>
              ) : (
                <Badge active={row.active}>
                  {row.active ? "Активна" : "На паузе"}
                </Badge>
              )}
            </td>
            <td>{number.format(row.clicks)}</td>
            <td>
              <ActionMenu
                label={"Действия: " + row.name}
                busy={busy.has(row.id)}
                actions={[
                  {
                    label: "Детали",
                    icon: <PanelRight size={14} />,
                    onSelect: () => {
                      setPreviewId(row.id);
                      setDrawerOpen(true);
                    },
                  },
                  {
                    label: "Редактировать",
                    icon: <Pencil size={14} />,
                    disabled: dirty,
                    onSelect: () => onEdit(row),
                  },
                  {
                    label: row.active ? "Поставить на паузу" : "Запустить",
                    icon: row.active ? <Pause size={14} /> : <Play size={14} />,
                    onSelect: () =>
                      setActive(new Set([row.id]), !row.active),
                  },
                  {
                    label: "Дублировать",
                    icon: <Copy size={14} />,
                    onSelect: () =>
                      run(new Set([row.id]), "Копия…", () =>
                        onDuplicate(row.id),
                      ),
                  },
                  {
                    label: "Удалить",
                    icon: <Trash2 size={14} />,
                    tone: "danger",
                    disabled: rows.length < 2 || (dirty && row.id === selected),
                    onSelect: () =>
                      run(new Set([row.id]), "Удаляем…", () => {
                        selection.set([row.id], false);
                        onRemove(row.id);
                      }),
                  },
                ]}
              />
            </td>
          </>
        )}
      />
      <CampaignSelection
        rows={rows}
        selection={selection}
        onSetActive={setActive}
        note={
          <>
            {hidden > 0 && (
              <span className="text-muted">скрыто фильтром: {hidden}</span>
            )}
            {matching < visible.length && (
              <button
                type="button"
                className="font-medium text-leaf hover:underline"
                onClick={() => selection.set(ids, true)}
              >
                Выбрать все {visible.length}
              </button>
            )}
          </>
        }
      />
      <Pagination
        page={pages.page}
        pageSize={pages.pageSize}
        total={pages.total}
        sizes={[10, 25, 50, 1000]}
        onPageChange={pages.setPage}
        onPageSizeChange={pages.setPageSize}
      />
      {preview && (
        <CampaignDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          id={drawerId}
          rows={rows}
          row={preview}
          dirty={dirty}
          onEdit={onEdit}
        />
      )}
    </Panel>
  );
}
