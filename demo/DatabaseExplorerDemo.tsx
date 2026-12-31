import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import {
  Button,
  DatabaseExplorer,
  emptyFilter,
  FilterBuilder,
  filterRows,
  readyConditions,
  SaveBar,
  schemaProblem,
  useLocale,
  type DatabaseTab,
  type DatabaseTable,
  type QueryHistoryEntry,
  type QueryResult,
  type SchemaColumn,
  type TableFilter,
} from "../src";

const strings = {
  ru: {
    shop: "Магазин",
    cities: ["Казань", "Самара", "Пермь", "Томск", "Тула"],
    names: ["Анна Белова", "Илья Орлов", "Мария Котова", "Павел Зуев"],
    goods: ["Чайник", "Лампа", "Рюкзак", "Плед", "Кружка", "Часы"],
    statuses: ["новый", "оплачен", "в пути", "доставлен"],
    reviews: ["Всё понравилось", "Пришло быстро", "Коробка помята"],
    months: ["янв", "фев", "мар", "апр", "май", "июн"],
    refresh: "Обновить",
    timeout: "canceling statement due to statement timeout",
    readOnly: "Демо-база только для чтения: начните запрос с SELECT.",
    noTable: (name: string) => `Таблица «${name}» не найдена.`,
  },
  en: {
    shop: "Shop",
    cities: ["Leeds", "Porto", "Ghent", "Turin", "Brno"],
    names: ["Anna Bell", "Liam Ortiz", "Maria Cotton", "Paul Novak"],
    goods: ["Kettle", "Lamp", "Backpack", "Blanket", "Mug", "Clock"],
    statuses: ["new", "paid", "shipped", "delivered"],
    reviews: ["Just as described", "Arrived fast", "The box was dented"],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    refresh: "Refresh",
    timeout: "canceling statement due to statement timeout",
    readOnly: "The demo database is read-only: start the query with SELECT.",
    noTable: (name: string) => `Table “${name}” not found.`,
  },
};
type Strings = (typeof strings)["en"];

const tables: DatabaseTable[] = [
  { name: "customers", rows: 312 },
  { name: "products", rows: 48 },
  { name: "orders", rows: 1240 },
  { name: "order_items", rows: 3118 },
  { name: "reviews", rows: 506 },
  { name: "coupons", rows: 0 },
  { name: "audit_log", rows: 86_500 },
  { name: "monthly_sales", rows: 6, view: true },
];

/** `id:type`, with `!` for required and `?` for searchable. */
const described: Record<string, string> = {
  customers: "id:number!? name:text!? email:text!? city:text joined:date!",
  products: "id:number!? title:text!? price:number! stock:number! attrs:json",
  orders:
    "id:number!? customer_id:number!? status:text! total:number! paid:boolean! coupon:text created_at:datetime!",
  order_items:
    "id:number!? order_id:number!? product_id:number! quantity:number! price:number!",
  reviews: "id:number!? product_id:number!? stars:number! body:text",
  coupons: "code:text!? discount:number! expires:date",
  audit_log: "id:number!? actor:text! action:text! at:datetime!",
  monthly_sales: "month:text! orders:number! revenue:number!",
};

const parse = (source: string): SchemaColumn[] =>
  source.split(" ").map((part) => {
    const [, name, type, required, search] = /^(\w+):(\w+)(!?)(\??)$/.exec(
      part,
    )!;
    return {
      // The id stays when the column is renamed: the records follow it.
      id: name!,
      name: name!,
      type: type!,
      required: !!required,
      search: !!search,
    };
  });

const initialSchemas = () =>
  Object.fromEntries(
    Object.entries(described).map(([table, source]) => [table, parse(source)]),
  );

const moment = (i: number) =>
  new Date(Date.UTC(2026, 11, 30, 18) - i * 5_400_000).toISOString();

/** The value of a column in the i-th record. */
function value(table: string, column: string, i: number, text: Strings) {
  const pick = <T,>(list: T[], at: number) => list[at % list.length]!;
  switch (column) {
    case "id":
      return i + 1;
    case "name":
    case "actor":
      return pick(text.names, i * 3 + 1);
    case "email":
      return `user${i + 1}@example.com`;
    case "city":
      return pick(text.cities, i * 2);
    case "joined":
    case "expires":
      return moment(i * 40).slice(0, 10);
    case "title":
      return pick(text.goods, i) + (i < 6 ? "" : ` ${Math.floor(i / 6) + 1}`);
    case "price":
      return 390 + ((i * 53) % 17) * 100;
    case "stock":
      return (i * 29) % 41;
    case "attrs":
      return i % 3 ? { weight: 200 + ((i * 70) % 900) } : null;
    case "customer_id":
      return ((i * 17) % 312) + 1;
    case "status":
      return pick(text.statuses, i * 3);
    case "total":
      return ((i * 37) % 90) * 100 + 490;
    case "paid":
      return i % 7 !== 0;
    case "coupon":
      return i % 5 ? null : "WINTER10";
    case "created_at":
    case "at":
      return moment(i);
    case "order_id":
      return Math.floor(i / 3) + 1;
    case "product_id":
      return ((i * 5) % 48) + 1;
    case "quantity":
      return (i % 4) + 1;
    case "stars":
      return 5 - ((i * 7) % 3);
    case "body":
      return i % 4 === 3 ? null : pick(text.reviews, i);
    case "action":
      return pick(["login", "update", "export", "delete"], i);
    case "month":
      return pick(text.months, i);
    case "orders":
      return 180 + ((i * 47) % 90);
    case "revenue":
      return 640_000 + ((i * 173) % 310) * 1000;
    default:
      return null; // A column added in the demo has no values yet.
  }
}

function records(
  table: string,
  columns: readonly SchemaColumn[],
  from: number,
  count: number,
  text: Strings,
): QueryResult {
  const total = tables.find((item) => item.name === table)!.rows!;
  return {
    columns: columns.map((column) => column.name),
    rows: Array.from(
      { length: Math.max(0, Math.min(count, total - from)) },
      (_, i) =>
        columns.map((column) => value(table, column.id, from + i, text)),
    ),
  };
}

export function DatabaseExplorerDemo() {
  const { system, code } = useLocale();
  const text = code.startsWith("ru") ? strings.ru : strings.en;

  const [list, setList] = useState<DatabaseTable[]>();
  const [table, setTable] = useState<string | null>("orders");
  const [tab, setTab] = useState<DatabaseTab>("data");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [attempt, setAttempt] = useState(0);
  const [retried, setRetried] = useState(false);
  const [schemas, setSchemas] = useState(initialSchemas);
  const [draft, setDraft] = useState<SchemaColumn[] | null>(null);
  const [query, setQuery] = useState("SELECT * FROM orders\nLIMIT 50");
  const [history, setHistory] = useState<QueryHistoryEntry[]>([]);
  const [filter, setFilter] = useState<TableFilter>(emptyFilter);
  const columns = table === null ? [] : schemas[table]!;
  // Unfinished conditions change nothing, so they load nothing either.
  const ready = readyConditions(filter, columns);

  useEffect(() => {
    const timer = setTimeout(() => setList(tables), 500);
    return () => clearTimeout(timer);
  }, []);

  // Stands in for a request: the records arrive a little later.
  const key = JSON.stringify([
    table,
    page,
    pageSize,
    attempt,
    code,
    ready.length ? [filter.match, ready] : null,
  ]);
  const [loaded, setLoaded] = useState<{
    key: string;
    table: string;
    result?: QueryResult;
    total?: number;
    error?: string;
  }>();
  useEffect(() => {
    if (table === null) return;
    const timer = setTimeout(() => {
      // The big table fails once, to show the way back.
      if (table === "audit_log" && !retried) {
        setLoaded({ key, table, error: text.timeout });
        return;
      }
      const all = tables.find((item) => item.name === table)!.rows!;
      const from = (page - 1) * pageSize;
      if (!ready.length) {
        const result = records(table, columns, from, pageSize, text);
        setLoaded({ key, table, result, total: all });
        return;
      }
      // The server's part: filter the whole table, then cut out a page.
      const whole = records(table, columns, 0, all, text);
      const found = filterRows(
        whole.rows,
        filter,
        columns,
        (row, column) => row[columns.findIndex((item) => item.id === column.id)],
      );
      setLoaded({
        key,
        table,
        result: { ...whole, rows: found.slice(from, from + pageSize) },
        total: found.length,
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [key, schemas]);
  const current = loaded?.table === table ? loaded : undefined;

  /** Stands in for a server: `select … from <table> [limit n]`. */
  async function run(sql: string): Promise<QueryResult> {
    await new Promise((done) => setTimeout(done, 600));
    if (!/^select\b/i.test(sql)) throw new Error(text.readOnly);
    const name = /\bfrom\s+(\w+)/i.exec(sql)?.[1]?.toLowerCase() ?? "";
    const found = tables.find((item) => item.name === name);
    if (!found) throw new Error(text.noTable(name));
    if (/count\(\*\)/i.test(sql))
      return { columns: ["count"], rows: [[found.rows]] };
    const limit = Number(/\blimit\s+(\d+)/i.exec(sql)?.[1] ?? 100);
    return records(name, schemas[name]!, 0, Math.min(limit, 500), text);
  }

  const view = tables.find((item) => item.name === table)?.view;
  const problem =
    draft &&
    schemaProblem({
      name: table!,
      columns: draft,
      uniqueKey: false,
      keepDays: null,
    });

  return (
    <DatabaseExplorer
      name={text.shop}
      tables={list}
      loading={!list}
      onRetry={() => setList(tables)}
      table={table}
      onTableChange={(next) => {
        setTable(next);
        setPage(1);
        setFilter(emptyFilter());
        setDraft(null);
        if (tab === "query") setTab("data");
      }}
      tab={tab}
      onTabChange={setTab}
      data={{
        result: current?.result,
        error: current?.error,
        loading: loaded?.key !== key,
        total:
          current?.total ??
          tables.find((item) => item.name === table)?.rows ??
          0,
        page,
        pageSize,
        onPageChange: setPage,
        onPageSizeChange: (size) => {
          setPageSize(size);
          setPage(1);
        },
        onRetry: () => {
          setRetried(true);
          setAttempt(attempt + 1);
        },
      }}
      toolbar={
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1 basis-64">
            <FilterBuilder
              key={table}
              columns={columns}
              value={filter}
              onChange={(next) => {
                setFilter(next);
                setPage(1);
              }}
            />
          </div>
          <Button tone="secondary" onClick={() => setAttempt(attempt + 1)}>
            <RotateCw size={13} aria-hidden="true" />
            {text.refresh}
          </Button>
        </div>
      }
      schema={{
        columns: table === null ? [] : (draft ?? schemas[table]),
        onRetry: () => {},
        // A view is described by its query, so its columns are not edited.
        onChange: view ? undefined : setDraft,
        footer: (
          <SaveBar
            dirty={draft !== null}
            error={problem ? system.schema.problems[problem.kind] : undefined}
            onReset={() => setDraft(null)}
            onSave={() => {
              if (problem) return;
              setSchemas({ ...schemas, [table!]: draft! });
              setDraft(null);
            }}
          />
        ),
      }}
      query={{
        value: query,
        onChange: setQuery,
        onRun: run,
        history,
        onHistoryChange: setHistory,
      }}
    />
  );
}
