import { AuthPage } from "./AuthPage";
import { LogIn, Network, ShieldHalf, Waypoints } from "lucide-react";
import { CampaignDialog } from "./CampaignDialog";
import { Report } from "./Report";
import { ChartLine, ChartNoAxesColumn, Grid3X3 } from "lucide-react";
import { ImageProvider } from "./ImageProvider";
import {
  Button,
  LoadingPage,
  GlassProvider,
  LocaleProvider,
  glassDefaults,
  type WorkspaceLayer,
} from "../src";
import { GlassControls } from "./GlassControls";
import { GlassPreview } from "./GlassPreview";
import { NodeHelp } from "./NodeHelp";
import { useLanguage } from "./i18n";
import { useTheme } from "./useTheme";
import { ShaderSettings } from "./ShaderSettings";
import { ImagePreview } from "./ImagePreview";
import { defaults } from "../src/atoms/dither";
import { CampaignMetrics } from "./CampaignMetrics";
import {
  AppLayout,
  DriverCredits,
  Sidebar,
  AccentPicker,
  ThemeToggle,
  useSelection,
} from "../src";
import { accents, useAccent } from "./useAccent";
import {
  LayoutGrid,
  LayoutDashboard,
  ListChecks,
  Store,
  Database,
  HardDrive,
  Settings,
  Blend,
  Droplet,
  SlidersHorizontal,
  Table2,
  Workflow,
  FolderTree,
  MessageSquareWarning,
  DatabaseZap,
  ListFilter,
  CalendarSync,
  UsersRound,
  HeartPulse,
  CommandIcon,
  PlugZap,
  ScrollText,
  SquareTerminal,
  BellRing,
  Inbox,
  CalendarRange,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { CampaignForm } from "./CampaignForm";
import { CampaignPreview } from "./CampaignPreview";
import { initialRows } from "./rows";
import { CampaignTable } from "./CampaignTable";
import { BigTable } from "./BigTable";
import { CampaignStructure } from "./CampaignStructure";
import { FeedbackPage } from "./FeedbackPage";
import { WidgetsDemo } from "./WidgetsDemo";
import { ListsDemo } from "./ListsDemo";
import { SettingsDemo } from "./SettingsDemo";
import { MarketDemo } from "./MarketDemo";
import { SchemaDemo } from "./SchemaDemo";
import { DriversDemo } from "./DriversDemo";
import { kitPages, isKitPage } from "./kitPages";
import { Mark } from "./Mark";

const NodePage = lazy(() => import("./NodePage"));

const pages = [
  { id: "all", icon: <LayoutGrid size={15} /> },
  {
    id: "form",
    group: "campaigns",
    icon: <SlidersHorizontal size={15} />,
  },
  {
    id: "table",
    group: "campaigns",
    icon: <Table2 size={15} />,
  },
  {
    id: "tree",
    group: "campaigns",
    icon: <FolderTree size={15} />,
  },
  {
    id: "charts",
    group: "analytics",
    icon: <ChartLine size={15} />,
  },
  {
    id: "traffic",
    group: "analytics",
    icon: <Grid3X3 size={15} />,
  },
  {
    id: "ranking",
    group: "analytics",
    icon: <ChartNoAxesColumn size={15} />,
  },
  {
    id: "feedback",
    group: "tools",
    icon: <MessageSquareWarning size={15} />,
  },
  {
    id: "widgets",
    group: "tools",
    icon: <LayoutDashboard size={15} />,
  },
  {
    id: "lists",
    group: "tools",
    icon: <ListChecks size={15} />,
  },
  {
    id: "settings",
    group: "tools",
    icon: <Settings size={15} />,
  },
  {
    id: "market",
    group: "tools",
    icon: <Store size={15} />,
  },
  {
    id: "drivers",
    group: "tools",
    icon: <HardDrive size={15} />,
  },
  {
    id: "schema",
    group: "tools",
    icon: <Database size={15} />,
  },
  {
    id: "connection",
    group: "tools",
    icon: <PlugZap size={15} />,
  },
  {
    id: "logs",
    group: "tools",
    icon: <ScrollText size={15} />,
  },
  {
    id: "query",
    group: "tools",
    icon: <SquareTerminal size={15} />,
  },
  {
    id: "toast",
    group: "tools",
    icon: <BellRing size={15} />,
  },
  {
    id: "empty",
    group: "tools",
    icon: <Inbox size={15} />,
  },
  {
    id: "daterange",
    group: "tools",
    icon: <CalendarRange size={15} />,
  },
  {
    id: "database",
    group: "tools",
    icon: <DatabaseZap size={15} />,
  },
  {
    id: "filters",
    group: "tools",
    icon: <ListFilter size={15} />,
  },
  {
    id: "schedule",
    group: "tools",
    icon: <CalendarSync size={15} />,
  },
  {
    id: "access",
    group: "tools",
    icon: <UsersRound size={15} />,
  },
  {
    id: "health",
    group: "tools",
    icon: <HeartPulse size={15} />,
  },
  {
    id: "proxy",
    group: "tools",
    icon: <Network size={15} />,
  },
  {
    id: "reverse",
    group: "tools",
    icon: <Waypoints size={15} />,
  },
  {
    id: "firewall",
    group: "tools",
    icon: <ShieldHalf size={15} />,
  },
  {
    id: "palette",
    group: "tools",
    icon: <CommandIcon size={15} />,
  },
  {
    id: "shader",
    group: "tools",
    icon: <Blend size={15} />,
  },
  {
    id: "glass",
    group: "tools",
    icon: <Droplet size={15} />,
  },
  {
    id: "nodes",
    group: "tools",
    icon: <Workflow size={15} />,
  },
  {
    id: "auth",
    group: "account",
    icon: <LogIn size={15} />,
  },
] as const;
type Page = (typeof pages)[number]["id"];
function currentPage(): Page {
  return (
    pages.find((item) => item.id === globalThis.location?.hash.slice(1))?.id ??
    "all"
  );
}
export function Demo() {
  const { dark, toggle } = useTheme();
  const { locale, toggle: switchLanguage } = useLanguage();
  const t = locale.messages;
  const accent = useAccent(dark);
  const [settings, setSettings] = useState(defaults);
  const [glass, setGlass] = useState(glassDefaults);
  const [editing, setEditing] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [nodeCount, setNodeCount] = useState(6);
  const [page, setPage] = useState(currentPage);
  const [previous, setPrevious] = useState<Page>("all");
  const kit = isKitPage(page) ? kitPages[page] : undefined;
  const isReport =
    page === "charts" || page === "traffic" || page === "ranking";
  const isTool =
    page === "shader" ||
    page === "glass" ||
    page === "nodes" ||
    page === "feedback" ||
    page === "widgets" ||
    page === "lists" ||
    page === "settings" ||
    page === "market" ||
    page === "schema" ||
    page === "drivers" ||
    kit !== undefined;
  const current = pages.find((item) => item.id === page)!;
  const links = pages.map((item) => ({
    ...item,
    label: t.pages[item.id],
    group: "group" in item ? t.groups[item.group] : undefined,
  }));
  useEffect(() => {
    const sync = () => {
      setZoom(false);
      setEditing(false);
      setPage(currentPage());
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function navigate(next: Page) {
    if (next === "auth" && page !== "auth") setPrevious(page);
    setZoom(false);
    setEditing(false);
    window.location.hash = next;
    setPage(next);
  }
  const [rows, setRows] = useState(initialRows);
  const [form, setForm] = useState(initialRows[0]);
  const found = rows.find((row) => row.id === form.id);
  // The campaign in the editor was deleted: move on to another one.
  if (!found) setForm(rows[0]);
  const saved = found ?? form;
  const dirty =
    form.name !== saved.name ||
    form.active !== saved.active ||
    form.goal !== saved.goal;
  const [done, setDone] = useState(false);
  function saveCampaign(row: typeof form) {
    setRows(rows.map((item) => (item.id === row.id ? row : item)));
    setForm(row);
    setDone(true);
  }
  const selection = useSelection<number>();
  function setActive(ids: ReadonlySet<number>, active: boolean) {
    // Updater form: table actions finish later and may overlap.
    setRows((rows) =>
      rows.map((row) => (ids.has(row.id) ? { ...row, active } : row)),
    );
    setForm((form) => (ids.has(form.id) ? { ...form, active } : form));
    setDone(false);
  }
  function duplicateCampaign(id: number) {
    setRows((rows) => {
      const next = Math.max(...rows.map((row) => row.id)) + 1;
      return rows.flatMap((row) =>
        row.id === id
          ? [row, { ...row, id: next, name: row.name + " (копия)", clicks: 0 }]
          : [row],
      );
    });
  }
  function removeCampaign(id: number) {
    setRows((rows) =>
      rows.length > 1 ? rows.filter((row) => row.id !== id) : rows,
    );
  }
  function editCampaign(row: typeof form) {
    if (page === "table" || page === "tree") navigate("form");
    setForm(row);
    setDone(false);
  }
  const layers: WorkspaceLayer[] = [];
  const enlarge = (
    <Button tone="secondary" onClick={() => setZoom(true)}>
      Развернуть
    </Button>
  );
  if (editing)
    layers.push({
      id: "edit",
      title: "Редактор шейдера",
      actions: enlarge,
      onClose: () => setEditing(false),
      content: (
        <div className="grid gap-3 p-3 lg:h-full lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="card-surface h-[45dvh] overflow-hidden lg:h-full lg:min-h-80">
            <ImagePreview settings={settings} />
          </div>
          <ShaderSettings settings={settings} set={setSettings} />
        </div>
      ),
    });
  if (zoom)
    layers.push({
      id: "zoom",
      title: "Просмотр изображения",
      onClose: () => setZoom(false),
      content: <ImagePreview settings={settings} />,
    });
  return (
    <LocaleProvider locale={locale}>
      <GlassProvider settings={glass}>
        <ImageProvider>
          <div
            data-theme={dark ? "dark" : "light"}
            style={accent.style}
            className="min-h-screen bg-paper text-ink antialiased"
          >
            {page === "auth" && (
              <AuthPage
                dark={dark}
                toggle={toggle}
                back={() => navigate(previous)}
                enter={() => navigate("table")}
              />
            )}
            <div hidden={page === "auth"}>
              <AppLayout
                layers={layers}
                navigation={
                  <Sidebar
                    items={links}
                    value={page}
                    onChange={navigate}
                    brand={<Mark />}
                    footer={
                      <div className="flex flex-wrap justify-center gap-1.5">
                        <ThemeToggle dark={dark} onToggle={toggle} />
                        <Button
                          tone="secondary"
                          className="w-7 shrink-0 px-0!"
                          title={t.switchTo}
                          aria-label={t.switchTo}
                          onClick={switchLanguage}
                        >
                          {locale.code.toUpperCase()}
                        </Button>
                      </div>
                    }
                  />
                }
                title={
                  <>
                    {current.icon}
                    {t.pages[page]}
                  </>
                }
                actions={
                  <>
                    {" "}
                    {page === "shader"
                      ? enlarge
                      : page !== "nodes" && (
                          <Button
                            tone="secondary"
                            onClick={() => setEditing(true)}
                          >
                            Шейдер
                          </Button>
                        )}{" "}
                    {!isReport &&
                      page !== "auth" &&
                      page !== "shader" &&
                      page !== "feedback" &&
                      page !== "widgets" &&
                      page !== "lists" &&
                      page !== "settings" &&
                      page !== "market" &&
                      page !== "schema" &&
                      page !== "drivers" &&
                      !kit &&
                      page !== "nodes" && (
                        <CampaignDialog value={form} onSave={saveCampaign} />
                      )}
                    <AccentPicker
                      options={accents}
                      value={accent.color}
                      onChange={accent.change}
                    />
                  </>
                }
                inspectorTitle={
                  isKitPage(page)
                    ? t.inspector[page]
                    :                   isReport
                    ? t.inspector.report
                    : page === "feedback"
                      ? t.inspector.feedback
                      : page === "widgets"
                        ? t.inspector.widgets
                        : page === "lists"
                          ? t.inspector.lists
                          : page === "settings"
                            ? t.inspector.settings
                            : page === "market"
                              ? t.inspector.market
                              : page === "schema"
                                ? t.inspector.schema
                                : page === "drivers"
                                  ? t.inspector.drivers
                        : page === "shader"
                        ? t.inspector.shader
                        : page === "glass"
                          ? t.inspector.glass
                          : page === "nodes"
                            ? t.inspector.nodes
                            : t.inspector.preview
                }
                inspector={
                  <>
                    {isReport && (
                      <div className="space-y-3 px-3 text-xs">
                        <p className="text-muted">Демонстрационные данные</p>
                        <p>
                          {page === "traffic"
                            ? "Клики распределены по часам условной недели. Наведи курсор на ячейку, чтобы увидеть количество."
                            : page === "charts"
                              ? "Примеры графиков из библиотеки. Наведи курсор или выбери график с клавиатуры и листай стрелками."
                              : "Кампании отсортированы по количеству кликов. Длина полосы указана относительно лидера."}
                        </p>
                        <Button onClick={() => navigate("table")}>
                          Все кампании
                        </Button>
                      </div>
                    )}
                    {page === "feedback" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Отправь пустую форму, чтобы увидеть ошибки. Они
                          исчезают по мере исправления.
                        </p>
                        <p>
                          Вкладки листаются стрелками. Столбец сортируется по
                          возрастанию, по убыванию, затем порядок сбрасывается.
                        </p>
                      </div>
                    )}
                    {page === "widgets" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Тяни виджет за заголовок, а размер меняй за правый
                          край, нижний край или уголок. Escape отменяет.
                        </p>
                        <p>
                          С клавиатуры: фокус на ручке, дальше стрелки.
                          Расстановка сохраняется в браузере.
                        </p>
                      </div>
                    )}
                    {page === "lists" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Действие стоит рядом с тем, на что действует: над
                          списком, в строке или под списком.
                        </p>
                        <p>
                          Главная кнопка одна. Остальные уходят в меню, когда
                          тесно, а опасные лежат там всегда.
                        </p>
                      </div>
                    )}
                    {page === "settings" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Переключатели применяются сразу, введённое
                          сохраняется кнопкой внизу.
                        </p>
                        <p>
                          Необратимое лежит отдельно и переспрашивает.
                        </p>
                      </div>
                    )}
                    {page === "market" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Без фильтров товары лежат полками по категориям, с
                          фильтрами или поиском одной сеткой.
                        </p>
                        <p>Все продукты и продавцы выдуманы.</p>
                      </div>
                    )}
                    {page === "schema" && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>
                          Пример в буфере, CSV или JSON, превращается в колонки
                          с типами. Справа видно, какими будут записи.
                        </p>
                      </div>
                    )}
                    {kit && (
                      <div className="space-y-3 px-3 text-xs text-muted">
                        <p>{kit.about[locale.code === "en" ? "en" : "ru"]}</p>
                      </div>
                    )}
                    {(page === "drivers" ||
                      page === "schema" ||
                      page === "connection" ||
                      page === "health") && (
                      <div className="px-3 pt-3">
                        <DriverCredits />
                      </div>
                    )}
                    <div hidden={isReport || isTool}>
                      <CampaignPreview
                        value={form}
                        settings={settings}
                        onEdit={() => setEditing(true)}
                      />
                    </div>
                    <div hidden={page !== "shader"}>
                      <ShaderSettings settings={settings} set={setSettings} />
                    </div>
                    {page === "glass" && (
                      <GlassControls settings={glass} set={setGlass} />
                    )}
                    {page === "nodes" && (
                      <NodeHelp count={nodeCount} setCount={setNodeCount} />
                    )}
                  </>
                }
              >
                {isReport && <Report key={page} id={page} rows={rows} />}
                {page === "all" && <CampaignMetrics rows={rows} />}
                <div
                  hidden={
                    isReport || page === "table" || page === "tree" || isTool
                  }
                >
                  <CampaignForm
                    value={form}
                    saved={done}
                    update={(patch) => {
                      setForm({ ...form, ...patch });
                      setDone(false);
                    }}
                    onSave={() => saveCampaign(form)}
                    onCancel={() => {
                      setForm(saved);
                      setDone(false);
                    }}
                  />
                </div>
                <div
                  hidden={
                    isReport || page === "form" || page === "tree" || isTool
                  }
                >
                  <CampaignTable
                    rows={rows}
                    selected={form.id}
                    dirty={dirty}
                    selection={selection}
                    onEdit={editCampaign}
                    onSetActive={setActive}
                    onDuplicate={duplicateCampaign}
                    onRemove={removeCampaign}
                  />
                </div>
                {(page === "all" || page === "tree") && (
                  <CampaignStructure
                    rows={rows}
                    selection={selection}
                    dirty={dirty}
                    onEdit={editCampaign}
                    onSetActive={setActive}
                  />
                )}
                {page === "table" && <BigTable />}
                {page === "feedback" && <FeedbackPage rows={rows} />}
                {page === "widgets" && <WidgetsDemo rows={rows} />}
                {page === "lists" && <ListsDemo />}
                {page === "settings" && <SettingsDemo />}
                {page === "market" && <MarketDemo />}
                {page === "schema" && <SchemaDemo />}
                {page === "drivers" && <DriversDemo />}
                {kit && <kit.Demo />}
                {page === "glass" && <GlassPreview />}
                {page === "nodes" && (
                  <div className="card-surface h-[calc(100dvh-84px)] min-h-96 overflow-hidden">
                    <Suspense
                      fallback={<LoadingPage stage="Загрузка редактора…" />}
                    >
                      <NodePage key={nodeCount} count={nodeCount} />
                    </Suspense>
                  </div>
                )}
                <div hidden={page !== "shader"}>
                  <div className="card-surface h-[calc(100dvh-84px)] min-h-64 overflow-hidden">
                    <ImagePreview settings={settings} />
                  </div>
                </div>
              </AppLayout>
            </div>
          </div>
        </ImageProvider>
      </GlassProvider>
    </LocaleProvider>
  );
}
