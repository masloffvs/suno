import { useState } from "react";
import {
  QueryEditor,
  useLocale,
  type QueryHistoryEntry,
  type QueryResult,
} from "../src";

const strings = {
  ru: {
    cities: ["Казань", "Самара", "Пермь", "Томск", "Тула"],
    names: ["Анна Белова", "Илья Орлов", "Мария Котова", "Павел Зуев"],
    goods: ["Чайник", "Лампа", "Рюкзак", "Плед", "Кружка", "Часы"],
    readOnly: "Демо-база только для чтения: начните запрос с SELECT.",
    noFrom: "Синтаксическая ошибка: не хватает FROM.",
    noTable: (name: string, known: string) =>
      `Таблица «${name}» не найдена. Есть: ${known}.`,
  },
  en: {
    cities: ["Leeds", "Porto", "Ghent", "Turin", "Brno"],
    names: ["Anna Bell", "Liam Ortiz", "Maria Cotton", "Paul Novak"],
    goods: ["Kettle", "Lamp", "Backpack", "Blanket", "Mug", "Clock"],
    readOnly: "The demo database is read-only: start the query with SELECT.",
    noFrom: "Syntax error: FROM is missing.",
    noTable: (name: string, known: string) =>
      `Table “${name}” not found. There are: ${known}.`,
  },
};
type Strings = (typeof strings)["en"];

const day = (i: number) =>
  new Date(Date.UTC(2026, 11, 30) - i * 86_400_000).toISOString().slice(0, 10);

function database(text: Strings): Record<string, QueryResult> {
  const pick = <T,>(list: T[], i: number) => list[i % list.length]!;
  const rows = <T,>(count: number, row: (i: number) => T) =>
    Array.from({ length: count }, (_, i) => row(i));
  return {
    orders: {
      columns: [
        "id",
        "customer",
        "city",
        "item",
        "quantity",
        "total",
        "paid",
        "coupon",
        "created_at",
      ],
      rows: rows(240, (i) => [
        1001 + i,
        pick(text.names, i * 3 + 1),
        pick(text.cities, i * 2),
        pick(text.goods, i * 5 + 2),
        (i % 4) + 1,
        ((i * 37) % 90) * 10 + 90,
        i % 7 !== 0,
        i % 5 ? null : "WINTER10",
        day(i % 60),
      ]),
    },
    customers: {
      columns: ["id", "name", "city", "orders", "since"],
      rows: rows(48, (i) => [
        i + 1,
        pick(text.names, i),
        pick(text.cities, i * 3),
        (i * 7) % 23,
        day(30 + i * 11),
      ]),
    },
    products: {
      columns: ["id", "title", "price", "stock"],
      rows: text.goods.map((title, i) => [
        i + 1,
        title,
        390 + ((i * 53) % 17) * 100,
        (i * 29) % 41,
      ]),
    },
  };
}

/** Stands in for a server: understands `select … from <table> [limit n]`. */
async function answer(query: string, text: Strings): Promise<QueryResult> {
  const durationMs = 8 + ((query.length * 13) % 140);
  await new Promise((done) => setTimeout(done, 500 + durationMs));
  if (!/^select\b/i.test(query)) throw new Error(text.readOnly);
  const name = /\bfrom\s+(\w+)/i.exec(query)?.[1]?.toLowerCase();
  if (!name) throw new Error(text.noFrom);
  const tables = database(text);
  const table = Object.hasOwn(tables, name) ? tables[name] : undefined;
  if (!table)
    throw new Error(text.noTable(name, Object.keys(tables).join(", ")));
  if (/count\(\*\)/i.test(query))
    return { columns: ["count"], rows: [[table.rows.length]], durationMs };
  const limit = /\blimit\s+(\d+)/i.exec(query)?.[1];
  return {
    columns: table.columns,
    rows: table.rows.slice(0, limit === undefined ? undefined : Number(limit)),
    durationMs,
  };
}

const past = (): QueryHistoryEntry[] => [
  {
    query: "SELECT * FROM customers\nORDER BY since",
    at: Date.now() - 12 * 60_000,
    durationMs: 24,
    rows: 48,
  },
  {
    query: "SELECT count(*) FROM orders",
    at: Date.now() - 47 * 60_000,
    durationMs: 11,
    rows: 1,
  },
  {
    query: "SELECT * FROM invoices",
    at: Date.now() - 26 * 3_600_000,
    durationMs: 6,
    failed: true,
  },
  {
    query: "SELECT title, price FROM products LIMIT 3",
    at: Date.now() - 50 * 3_600_000,
    durationMs: 9,
    rows: 3,
  },
];

export function QueryEditorDemo() {
  const { code } = useLocale();
  const text = code.startsWith("ru") ? strings.ru : strings.en;
  const [query, setQuery] = useState("SELECT * FROM orders\nLIMIT 100");
  const [history, setHistory] = useState(past);
  return (
    <QueryEditor
      value={query}
      onChange={setQuery}
      onRun={(sql) => answer(sql, text)}
      history={history}
      onHistoryChange={setHistory}
    />
  );
}
