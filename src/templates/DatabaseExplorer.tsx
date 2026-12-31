import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ChevronDown,
  Columns3,
  Plus,
  SquareTerminal,
  Table2,
} from "lucide-react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { ColumnsEditor } from "../molecules/ColumnsEditor";
import { DataTable, type Column } from "../molecules/DataTable";
import { EmptyState, LoadFailed } from "../molecules/EmptyState";
import { ListPicker } from "../molecules/ListPicker";
import { LoadingPage } from "../molecules/LoadingPage";
import { Pagination } from "../molecules/Pagination";
import type { QueryResult } from "../molecules/query";
import { QueryResultTable } from "../molecules/QueryResultTable";
import {
  columnTypes,
  newColumn,
  type ColumnType,
  type SchemaColumn,
} from "../molecules/schema";
import { SearchField } from "../molecules/SearchField";
import { Tabs, type Tab } from "../molecules/Tabs";
import { QueryEditor } from "./QueryEditor";

export type DatabaseTable = {
  /** Also what tells the tables apart. */
  name: string;
  /** How many records it holds; an estimate will do. */
  rows?: number;
  /** Tables of one group stand together under it, such as a schema. */
  group?: string;
  view?: boolean;
};

export type DatabaseTab = "data" | "schema" | "query";

/** One page of the records of the chosen table. */
export type DatabaseData = {
  /**
   * The records of this page. Leave it out while another table loads; while
   * paging keep the previous one, and it stays dimmed.
   */
  result?: QueryResult;
  page: number;
  pageSize: number;
  sizes?: number[];
  /** Records in all the pages, after any filter. */
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  loading?: boolean;
  /** What the server answered. */
  error?: string;
  onRetry: () => void;
};

/** The columns of the chosen table. */
export type DatabaseSchema = {
  columns?: SchemaColumn[];
  /** If the app's types differ from the kit's. */
  types?: readonly ColumnType[];
  loading?: boolean;
  error?: string;
  onRetry: () => void;
  /** Makes the columns editable. Keep a draft and save it yourself. */
  onChange?: (columns: SchemaColumn[]) => void;
  /** Under the columns, such as a SaveBar. */
  footer?: ReactNode;
};

const card = "card-surface overflow-hidden bg-panel";

function Loading({ label }: { label: string }) {
  return (
    <div className="relative h-40">
      <LoadingPage stage={label} />
    </div>
  );
}

function Columns({
  columns,
  types,
  label,
}: {
  columns: SchemaColumn[];
  types: readonly ColumnType[];
  label: string;
}) {
  const { system } = useLocale();
  const text = system.schema;
  const shown = useMemo((): Column<SchemaColumn>[] => {
    const type = (column: SchemaColumn) =>
      types.find((item) => item.value === column.type)?.label ?? column.type;
    return [
      {
        id: "name",
        title: text.column,
        sortBy: (column) => column.name,
        cell: (column) => {
          // Under the name, so a narrow screen needs no more columns.
          const flags = [
            column.required && text.required,
            column.search && text.search,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <div className="py-0.5">
              <span className="block truncate font-mono" title={column.name}>
                {column.name}
              </span>
              {flags && (
                <span className="block truncate text-[11px] text-muted">
                  {flags}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "type",
        title: text.type,
        width: 128,
        sortBy: type,
        cell: (column) => (
          <span className="block truncate text-muted">{type(column)}</span>
        ),
      },
    ];
  }, [types, text]);
  return (
    <DataTable
      label={label}
      items={columns}
      itemKey={(column) => column.id}
      columns={shown}
    />
  );
}

/**
 * What is inside a database: its tables on the left; the records, the columns
 * and a query field on the right. On a narrow screen the list folds into a
 * button with the name of the chosen table.
 *
 * It is controlled: the chosen table, the tab and all the data are yours.
 */
export function DatabaseExplorer({
  name,
  tables,
  loading = false,
  error,
  onRetry,
  table,
  onTableChange,
  tab,
  onTabChange,
  data,
  toolbar,
  schema,
  query,
}: {
  /** Name of the database, above the list. */
  name?: string;
  /** Leave out until they have arrived. */
  tables?: readonly DatabaseTable[];
  /** The list of tables is on its way. */
  loading?: boolean;
  /** Why the list of tables did not arrive. */
  error?: string;
  onRetry: () => void;
  table: string | null;
  /** Start `data.page` from 1 again here. */
  onTableChange: (name: string) => void;
  tab: DatabaseTab;
  onTabChange: (tab: DatabaseTab) => void;
  data: DatabaseData;
  /** Above the records, such as filters. */
  toolbar?: ReactNode;
  schema: DatabaseSchema;
  /** Props of the query editor. Without them there is no Query tab. */
  query?: ComponentProps<typeof QueryEditor>;
}) {
  const { system, number, code } = useLocale();
  const text = system.database;
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const records = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  // Until the reader says otherwise, the list is open while nothing is chosen.
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? (table === null || !!error);

  // A new page is read from its top.
  useEffect(() => {
    const view = records.current?.querySelector(".suno-vtable");
    if (view) view.scrollTop = 0;
  }, [data.result]);

  const counted = (rows: number) => system.query.rows(rows, number(rows));
  const selected = tables?.find((item) => item.name === table);
  const words = search.toLocaleLowerCase(code).split(/\s+/).filter(Boolean);
  const found = (tables ?? []).filter((item) => {
    const where = `${item.group ?? ""} ${item.name}`.toLocaleLowerCase(code);
    return words.every((word) => where.includes(word));
  });

  function close() {
    setToggled(false);
    // Only there on a narrow screen; elsewhere the focus stays in the list.
    toggle.current?.focus();
  }
  function onListClick(event: MouseEvent) {
    // Arrow keys also click the radio they land on, but with no detail.
    if (event.detail && (event.target as Element).closest("label")) close();
  }
  function onListKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    if (!(event.target as Element).matches("input[type=radio]")) return;
    event.preventDefault();
    close();
  }

  const nothingChosen = (
    <div className={card}>
      <EmptyState
        size="compact"
        icon={<Table2 />}
        title={
          tables && !tables.length && !error ? text.noTables : text.pickTable
        }
      />
    </div>
  );

  function recordsView(chosen: string) {
    const { result, total } = data;
    return (
      <section aria-label={text.rowsOf(chosen)} className={`${card} pb-1`}>
        {toolbar ? (
          <div className="@container p-3">{toolbar}</div>
        ) : (
          <div className="h-3" />
        )}
        <p role="status" className="sr-only">
          {data.loading && !data.error ? text.loadingRows : ""}
        </p>
        {data.error ? (
          <LoadFailed
            size="compact"
            details={data.error}
            busy={data.loading}
            onRetry={data.onRetry}
          />
        ) : !result ? (
          <Loading label={text.loadingRows} />
        ) : total === 0 && !result.rows.length ? (
          <EmptyState
            size="compact"
            icon={<Table2 />}
            title={selected?.rows === 0 ? text.emptyTable : system.query.noRows}
          />
        ) : (
          <div
            ref={records}
            aria-busy={data.loading}
            className={data.loading ? "opacity-50" : ""}
          >
            <QueryResultTable
              key={chosen}
              result={result}
              label={text.rowsOf(chosen)}
            />
          </div>
        )}
        {total > 0 && (
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            sizes={data.sizes}
            total={total}
            onPageChange={data.onPageChange}
            onPageSizeChange={data.onPageSizeChange}
          />
        )}
      </section>
    );
  }

  const types =
    schema.types ??
    columnTypes.map((type) => ({
      value: type,
      label: system.schema.types[type],
      searchable: type !== "json",
    }));

  function schemaView(chosen: string) {
    const { columns, onChange } = schema;
    return (
      <div className="space-y-3">
        <section aria-label={text.columnsOf(chosen)} className={`${card} pb-1`}>
          {schema.error ? (
            <LoadFailed
              size="compact"
              details={schema.error}
              busy={schema.loading}
              onRetry={schema.onRetry}
            />
          ) : !columns ? (
            <Loading label={text.loadingColumns} />
          ) : onChange ? (
            <div className="@container px-3 pt-3 pb-2" aria-busy={schema.loading}>
              <ColumnsEditor
                key={chosen}
                idPrefix={id}
                columns={columns}
                types={types}
                onChange={onChange}
              />
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  tone="secondary"
                  onClick={() =>
                    onChange([...columns, newColumn("", types[0]?.value)])
                  }
                >
                  <Plus size={13} aria-hidden="true" />
                  {system.schema.add}
                </Button>
                <p className="min-w-0 flex-1 basis-48 text-[11px] text-muted">
                  {system.schema.help}
                </p>
              </div>
            </div>
          ) : !columns.length ? (
            <EmptyState
              size="compact"
              icon={<Columns3 />}
              title={text.noColumns}
            />
          ) : (
            <div className="pt-3" aria-busy={schema.loading}>
              <Columns
                key={chosen}
                columns={columns}
                types={types}
                label={text.columnsOf(chosen)}
              />
            </div>
          )}
        </section>
        {schema.footer}
      </div>
    );
  }

  // All panels stay mounted, so that the query field keeps its last result;
  // the other two are only filled while open.
  const tabs: Tab<DatabaseTab>[] = [
    {
      id: "data",
      label: text.data,
      icon: <Table2 size={13} aria-hidden="true" />,
      content:
        tab !== "data"
          ? null
          : table === null
            ? nothingChosen
            : recordsView(table),
    },
    {
      id: "schema",
      label: text.schema,
      icon: <Columns3 size={13} aria-hidden="true" />,
      content:
        tab !== "schema"
          ? null
          : table === null
            ? nothingChosen
            : schemaView(table),
    },
  ];
  if (query)
    tabs.push({
      id: "query",
      label: text.query,
      icon: <SquareTerminal size={13} aria-hidden="true" />,
      content: <QueryEditor {...query} />,
    });

  return (
    <div className="@container mx-auto w-full max-w-6xl">
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-start">
        <div className="min-w-0 @2xl:sticky @2xl:top-14 @2xl:w-56 @2xl:shrink-0 @4xl:w-64">
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            onClick={() => setToggled(!open)}
            className={`${card} flex min-h-11 w-full items-center gap-2 px-4 text-left text-xs @2xl:hidden`}
          >
            <Table2 size={14} aria-hidden="true" className="text-leaf" />
            <span className="sr-only">{text.tables}: </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
              {table ?? text.pickTable}
            </span>
            {selected?.rows !== undefined && (
              <span className="shrink-0 text-muted tabular-nums">
                {counted(selected.rows)}
              </span>
            )}
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`shrink-0 text-muted ${open ? "rotate-180" : ""}`}
            />
          </button>
          <nav
            id={`${id}-list`}
            aria-labelledby={`${id}-title`}
            className={`${card} p-2 @2xl:mt-0 @2xl:block ${open ? "mt-2" : "hidden"}`}
          >
            <h2
              id={`${id}-title`}
              className="px-2 pt-1 pb-2 text-[13px] font-semibold wrap-anywhere"
            >
              {name ?? text.tables}
              {tables && (
                <span className="ml-1.5 font-normal text-muted tabular-nums">
                  {number(tables.length)}
                </span>
              )}
            </h2>
            {error ? (
              <LoadFailed
                size="compact"
                details={error}
                busy={loading}
                onRetry={onRetry}
              />
            ) : !tables || (loading && !tables.length) ? (
              <Loading label={text.loadingTables} />
            ) : !tables.length ? (
              <EmptyState
                size="compact"
                icon={<Table2 />}
                title={text.noTables}
              />
            ) : (
              <div aria-busy={loading}>
                <SearchField
                  label={text.search}
                  value={search}
                  onChange={setSearch}
                />
                <div
                  onClick={onListClick}
                  onKeyDown={onListKeyDown}
                  // The space below is what fades while nothing is cut off.
                  className="relative mt-1 max-h-[50dvh] overflow-y-auto px-1 pt-1 pb-5 wrap-anywhere [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)] @2xl:max-h-[calc(100dvh-15rem)]"
                >
                  <ListPicker
                    label={text.tables}
                    searchable={false}
                    value={table}
                    onChange={onTableChange}
                    items={found.map((item) => ({
                      id: item.name,
                      title: item.name,
                      group: item.group,
                      description: [
                        item.view && text.view,
                        item.rows !== undefined && counted(item.rows),
                      ]
                        .filter(Boolean)
                        .join(" · "),
                    }))}
                  />
                </div>
              </div>
            )}
          </nav>
        </div>

        <div className="min-w-0 flex-1">
          {table !== null && (
            <header className="hidden min-w-0 items-baseline gap-2 px-1 pb-1 @2xl:flex">
              <h2 className="min-w-0 truncate text-lg font-medium tracking-tight">
                {table}
              </h2>
              {selected?.rows !== undefined && (
                <p className="shrink-0 text-xs text-muted tabular-nums">
                  {counted(selected.rows)}
                </p>
              )}
            </header>
          )}
          <Tabs
            label={text.sections}
            items={tabs}
            value={tab}
            onChange={onTabChange}
            keepMounted
          />
        </div>
      </div>
    </div>
  );
}
