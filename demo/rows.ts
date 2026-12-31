import { defaults, type Campaign } from "./campaign";
export type Row = Campaign & { id: number; clicks: number };
const featured: Row[] = [
  { ...defaults, id: 101, clicks: 3140 },
  { id: 102, name: "Ретаргетинг", goal: "Продажи", active: true, clicks: 821 },
  {
    id: 103,
    name: "Партнёрские каналы",
    goal: "Охват",
    active: false,
    clicks: 470,
  },
  {
    id: 104,
    name: "Новая коллекция",
    goal: "Продажи",
    active: true,
    clicks: 2204,
  },
  {
    id: 105,
    name: "Подписка на канал",
    goal: "Трафик",
    active: false,
    clicks: 1500,
  },
];
// Enough generated rows to page through; the same on every load.
const topics = [
  "Осенняя распродажа",
  "Email-рассылка",
  "Блогеры",
  "Промокод",
  "Вебинар",
  "Баннеры",
  "Поисковая реклама",
  "Видеоролики",
];
const goals = ["Трафик", "Продажи", "Охват"];
export const initialRows: Row[] = [
  ...featured,
  ...Array.from({ length: 52 }, (_, i) => ({
    id: 106 + i,
    name: `${topics[i % topics.length]} · волна ${Math.floor(i / topics.length) + 1}`,
    goal: goals[(i * 5 + Math.floor(i / 7)) % goals.length],
    active: i % 4 !== 1,
    clicks: 90 + ((i * 739) % 2600),
  })),
];
export type Order = {
  key: "name" | "clicks";
  direction: "ascending" | "descending";
};
export function selectRows(
  rows: Row[],
  query: string,
  status: string,
  order: Order,
) {
  const needle = query.trim().toLowerCase();
  const result = rows.filter(
    (row) =>
      (status === "all" || row.active === (status === "active")) &&
      [row.name, row.goal, String(row.id)].some((v) =>
        v.toLowerCase().includes(needle),
      ),
  );
  return result.sort(
    (a, b) =>
      (order.direction === "ascending" ? 1 : -1) *
      (order.key === "name"
        ? a.name.localeCompare(b.name, "ru")
        : a.clicks - b.clicks),
  );
}
