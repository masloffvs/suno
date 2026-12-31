import { useEffect, useRef, useState } from "react";
import { KeyRound, Plus, Settings, Sparkles } from "lucide-react";
import {
  Alert,
  Button,
  DataTable,
  DriverArt,
  EmptyState,
  ListPanel,
  LoadFailed,
  NothingFound,
  useLocale,
  type Column,
} from "../src";

const texts = {
  ru: {
    firstTitle: "Пока нет ни одной базы",
    firstText:
      "Подключите свою или соберите новую: таблицы, ключи и отчёты появятся здесь.",
    add: "Добавить базу",
    sample: "Открыть пример",
    demo: "Это демо: на самом деле ничего не подключается.",
    projects: "Проекты",
    find: "Найти проект",
    name: "Название",
    tables: "Таблицы",
    create: (name: string) => `Создать «${name}»`,
    rows: ["Склад", "Витрина", "Выставка", "Рассылки"],
    events: "События",
    again: "Показать ошибку снова",
    loaded: "Загружено: 128 событий за сутки.",
    settings: "Настройки подключения",
    keysTitle: "Ключей пока нет",
    keysText: "Ключ открывает приложению доступ к базе.",
    key: "Выпустить ключ",
    reportTitle: "Отчёт не загрузился",
  },
  en: {
    firstTitle: "No databases yet",
    firstText:
      "Connect yours or make a new one: tables, keys and reports will show up here.",
    add: "Add database",
    sample: "Open a sample",
    demo: "This is a demo: nothing is really connected.",
    projects: "Projects",
    find: "Find a project",
    name: "Name",
    tables: "Tables",
    create: (name: string) => `Create “${name}”`,
    rows: ["Warehouse", "Storefront", "Exhibition", "Newsletters"],
    events: "Events",
    again: "Show the error again",
    loaded: "Loaded: 128 events in the last day.",
    settings: "Connection settings",
    keysTitle: "No keys yet",
    keysText: "A key lets an app into the database.",
    key: "Issue a key",
    reportTitle: "The report did not load",
  },
};

type Row = { name: string; tables: number };
const card = "card-surface min-w-0 overflow-hidden bg-panel";

export function EmptyStateDemo() {
  const t = texts[useLocale().code === "ru" ? "ru" : "en"];
  const [notice, setNotice] = useState(false);
  const [query, setQuery] = useState("qwerty");
  const [made, setMade] = useState<string[]>([]);
  const [load, setLoad] = useState<"failed" | "busy" | "ready">("failed");
  const search = useRef<HTMLDivElement>(null);

  // Stands in for a request that succeeds the second time.
  useEffect(() => {
    if (load !== "busy") return;
    const timer = setTimeout(() => setLoad("ready"), 1200);
    return () => clearTimeout(timer);
  }, [load]);

  const rows: Row[] = [...t.rows, ...made].map((name, index) => ({
    name,
    tables: [3, 6, 1, 1][index] ?? 0,
  }));
  const found = rows.filter((row) =>
    row.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const columns: Column<Row>[] = [
    { id: "name", title: t.name, cell: (row) => row.name },
    {
      id: "tables",
      title: t.tables,
      width: 100,
      align: "end",
      cell: (row) => row.tables,
    },
  ];
  // The empty state leaves together with its button: the focus goes to search.
  const backToSearch = () => search.current?.querySelector("input")?.focus();
  const notYet = () => setNotice(true);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-3">
      {notice && <Alert title={t.demo} onClose={() => setNotice(false)} />}

      <div className={card}>
        <EmptyState
          title={t.firstTitle}
          art={<DriverArt driver="postgres" />}
          actions={[
            { label: t.add, icon: <Plus size={13} />, onSelect: notYet },
            {
              label: t.sample,
              icon: <Sparkles size={13} />,
              onSelect: notYet,
            },
          ]}
        >
          {t.firstText}
        </EmptyState>
      </div>

      <div ref={search}>
        <ListPanel
          title={t.projects}
          count={found.length}
          search={{ value: query, onChange: setQuery, label: t.find }}
        >
          {found.length ? (
            <DataTable
              label={t.projects}
              items={found}
              itemKey={(row) => row.name}
              columns={columns}
            />
          ) : (
            <NothingFound
              size="compact"
              query={query}
              action={{
                label: t.create(query.trim()),
                icon: <Plus size={13} />,
                onSelect: () => {
                  setMade([...made, query.trim()]);
                  backToSearch();
                },
              }}
              onReset={() => {
                setQuery("");
                backToSearch();
              }}
            />
          )}
        </ListPanel>
      </div>

      <div className={card}>
        {load === "ready" ? (
          <div className="space-y-2 p-4 text-xs">
            <h3 className="text-[13px] font-semibold">{t.events}</h3>
            <p role="status">{t.loaded}</p>
            <Button tone="secondary" onClick={() => setLoad("failed")}>
              {t.again}
            </Button>
          </div>
        ) : (
          <LoadFailed
            details="connect ECONNREFUSED 127.0.0.1:9428"
            busy={load === "busy"}
            onRetry={() => setLoad("busy")}
            action={{
              label: t.settings,
              icon: <Settings size={13} />,
              onSelect: notYet,
            }}
          />
        )}
      </div>

      {/* The compact size, side by side where there is room. */}
      <div className="@container">
        <div className="grid gap-3 @xl:grid-cols-2">
          <div className={`${card} flex`}>
            <EmptyState
              size="compact"
              title={t.keysTitle}
              icon={<KeyRound />}
              actions={[{ label: t.key, onSelect: notYet }]}
            >
              {t.keysText}
            </EmptyState>
          </div>
          <div className={`${card} flex`}>
            <LoadFailed
              size="compact"
              title={t.reportTitle}
              onRetry={notYet}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
