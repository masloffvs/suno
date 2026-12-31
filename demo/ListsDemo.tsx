import { useState } from "react";
import { Download, KeyRound, Plug, Plus, Trash2, Upload } from "lucide-react";
import {
  ActionMenu,
  Badge,
  Button,
  DataTable,
  ListPanel,
  Switch,
  Tabs,
  type Column,
} from "../src";

type Project = { name: string; tables: number; created: string };
type Table = { name: string; columns: number; days: number };
type Disk = {
  name: string;
  status: "system" | "on" | "off";
  use?: string;
  data?: string;
  free: number;
  total: number;
  speed?: string;
};

const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const nothing = () => {};
const link = "font-medium text-leaf hover:underline";

/** One menu at the end of a row, under a heading that is only read out. */
function rowMenu<T>(name: (item: T) => string): Column<T> {
  return {
    id: "actions",
    title: "",
    width: 56,
    align: "end",
    cell: (item) => (
      <ActionMenu
        label={"Действия: " + name(item)}
        actions={[
          { label: "Переименовать", onSelect: nothing },
          {
            label: "Удалить",
            icon: <Trash2 size={14} />,
            tone: "danger",
            onSelect: nothing,
          },
        ]}
      />
    ),
  };
}

const projectColumns: Column<Project>[] = [
  {
    id: "name",
    title: "Название",
    sortBy: (p) => p.name,
    cell: (p) => (
      <button type="button" className={link}>
        {p.name}
      </button>
    ),
  },
  {
    id: "tables",
    title: "Таблицы",
    width: 100,
    align: "end",
    sortBy: (p) => p.tables,
    cell: (p) => p.tables,
  },
  {
    id: "created",
    title: "Создано",
    width: 120,
    sortBy: (p) => p.created,
    cell: (p) => p.created,
  },
  rowMenu((p) => p.name),
];

const tableColumns: Column<Table>[] = [
  {
    id: "name",
    title: "Название",
    sortBy: (t) => t.name,
    cell: (t) => (
      <button type="button" className={link}>
        {t.name}
      </button>
    ),
  },
  {
    id: "columns",
    title: "Колонки",
    width: 100,
    align: "end",
    sortBy: (t) => t.columns,
    cell: (t) => t.columns,
  },
  {
    id: "days",
    title: "Хранить",
    width: 100,
    sortBy: (t) => t.days,
    cell: (t) => t.days + " дней",
  },
  {
    id: "record",
    title: "",
    width: 130,
    align: "end",
    // The action used most often stays in the row, the rest in its menu.
    cell: () => (
      <Button tone="secondary" onClick={nothing}>
        <Plus size={13} />
        Запись
      </Button>
    ),
  },
  rowMenu((t) => t.name),
];

const diskColumns: Column<Disk>[] = [
  {
    id: "name",
    title: "Диск",
    cell: (d) => (
      <div className="py-1">
        <p className="font-medium">{d.name}</p>
        {d.use && (
          <p className="truncate text-muted">
            {d.use} · {d.data}
          </p>
        )}
      </div>
    ),
  },
  {
    id: "status",
    title: "Статус",
    width: 130,
    cell: (d) =>
      d.status === "off" ? (
        <Button tone="secondary" onClick={nothing}>
          <Plug size={13} />
          Подключить
        </Button>
      ) : (
        <Badge active>
          {d.status === "system" ? "Всегда включён" : "Подключён"}
        </Badge>
      ),
  },
  {
    id: "free",
    title: "Место",
    width: 210,
    cell: (d) => (
      <div>
        <p className="whitespace-nowrap">
          свободно {number.format(d.free)} из {number.format(d.total)} ГБ
        </p>
        <div aria-hidden="true" className="mt-1 h-1 rounded-full bg-line">
          <div
            className="h-full rounded-full bg-leaf"
            style={{ width: 100 - (d.free / d.total) * 100 + "%" }}
          />
        </div>
      </div>
    ),
  },
  {
    id: "speed",
    title: "Чтение / запись",
    width: 150,
    align: "end",
    cell: (d) => d.speed ?? <span className="text-muted">—</span>,
  },
  rowMenu((d) => d.name),
];

const projects: Project[] = [
  { name: "Склад", tables: 3, created: "30.12.2026" },
  { name: "Витрина", tables: 6, created: "28.12.2026" },
  { name: "Выставка", tables: 1, created: "28.12.2026" },
  { name: "Рассылки", tables: 1, created: "26.12.2026" },
];
const tables: Table[] = [
  { name: "detections", columns: 5, days: 90 },
  { name: "door_requests", columns: 4, days: 90 },
  { name: "faces", columns: 5, days: 90 },
];
const disks: Disk[] = [
  {
    name: "Системный диск",
    status: "system",
    use: "Записи",
    data: "813 МБ",
    free: 62.3,
    total: 82.9,
    speed: "437 / 46 МБ/с",
  },
  {
    name: "media001",
    status: "on",
    use: "Файлы",
    data: "37 МБ",
    free: 199.4,
    total: 210.2,
    speed: "117 / 110 МБ/с",
  },
  { name: "vector001", status: "off", free: 99.7, total: 105.1 },
];

export function ListsDemo() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"tables" | "keys">("tables");
  const [auto, setAuto] = useState(true);
  const [made, setMade] = useState<{ name: string }[]>([]);
  const found = projects.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const create = () =>
    setMade((list) => [...list, { name: "Материализатор " + (list.length + 1) }]);

  return (
    <div className="space-y-3">
      <ListPanel
        title="Проекты"
        count={found.length}
        search={{ value: query, onChange: setQuery, label: "Найти проект" }}
        actions={[
          {
            label: "Импорт из JSON",
            icon: <Upload size={13} />,
            onSelect: nothing,
          },
          {
            label: "Создать проект",
            icon: <Plus size={13} />,
            primary: true,
            onSelect: nothing,
          },
        ]}
      >
        <DataTable
          label="Проекты"
          items={found}
          itemKey={(p) => p.name}
          columns={projectColumns}
          minWidth={460}
        />
      </ListPanel>

      {/* Actions belong to a tab, so they are inside it. */}
      <div className="mx-auto max-w-5xl">
        <Tabs
          label="Склад"
          value={tab}
          onChange={setTab}
          items={[
            {
              id: "tables",
              label: "Таблицы",
              badge: tables.length,
              content: (
                <ListPanel
                  title="Таблицы"
                  hideTitle
                  actions={[
                    {
                      label: "Импорт из JSON",
                      icon: <Upload size={13} />,
                      onSelect: nothing,
                    },
                    {
                      label: "Экспорт",
                      icon: <Download size={13} />,
                      onSelect: nothing,
                    },
                    {
                      label: "Удалить проект",
                      icon: <Trash2 size={13} />,
                      tone: "danger",
                      onSelect: nothing,
                    },
                    {
                      label: "Создать таблицу",
                      icon: <Plus size={13} />,
                      primary: true,
                      onSelect: nothing,
                    },
                  ]}
                >
                  <DataTable
                    label="Таблицы"
                    items={tables}
                    itemKey={(t) => t.name}
                    columns={tableColumns}
                    minWidth={540}
                  />
                </ListPanel>
              ),
            },
            {
              id: "keys",
              label: "Ключи",
              content: (
                <ListPanel
                  title="Ключи"
                  hideTitle
                  actions={[
                    {
                      label: "Выпустить ключ",
                      icon: <KeyRound size={13} />,
                      primary: true,
                      onSelect: nothing,
                    },
                  ]}
                >
                  <p className="px-4 pb-5 text-center text-xs text-muted">
                    Ключей пока нет.
                  </p>
                </ListPanel>
              ),
            },
          ]}
        />
      </div>

      <ListPanel
        title="Диски"
        count={disks.length}
        footer={
          <label className="flex items-center gap-2">
            <Switch
              label="Добавлять новые диски автоматически"
              checked={auto}
              onChange={setAuto}
            />
            Добавлять новые диски автоматически
          </label>
        }
      >
        <DataTable
          label="Диски"
          items={disks}
          itemKey={(d) => d.name}
          columns={diskColumns}
          minWidth={720}
        />
      </ListPanel>

      <ListPanel
        title="Материализаторы"
        count={made.length}
        actions={
          made.length
            ? [
                {
                  label: "Создать",
                  icon: <Plus size={13} />,
                  primary: true,
                  onSelect: create,
                },
              ]
            : []
        }
      >
        {made.length ? (
          <ul className="space-y-1 px-4 pb-3 text-xs">
            {made.map((item) => (
              <li key={item.name}>{item.name}</li>
            ))}
          </ul>
        ) : (
          // An empty list explains itself and offers the first step.
          <div className="grid justify-items-center gap-2 px-4 pt-2 pb-6 text-center text-xs">
            <p className="text-muted">
              Материализаторов пока нет. Они открывают таблицы за токены.
            </p>
            <Button onClick={create}>
              <Plus size={13} />
              Создать материализатор
            </Button>
          </div>
        )}
      </ListPanel>
    </div>
  );
}
