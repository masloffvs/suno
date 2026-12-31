import { useMemo, useState } from "react";
import {
  emptyFilter,
  FilterBuilder,
  filterRows,
  NothingFound,
  QueryResultTable,
  useLocale,
  type TableFilter,
} from "../src";

const strings = {
  ru: {
    orders: "Заказы",
    customer: "Покупатель",
    city: "Город",
    total: "Сумма",
    paid: "Оплачен",
    created: "Создан",
    note: "Комментарий",
    found: (count: string, total: string) => `Найдено: ${count} из ${total}`,
    names: ["Анна Белова", "Илья Орлов", "Мария Котова", "Павел Зуев"],
    cities: ["Казань", "Самара", "Пермь", "Томск", "Тула"],
    notes: ["Позвонить заранее", "", "Оставить у двери", "", "Подарок"],
  },
  en: {
    orders: "Orders",
    customer: "Customer",
    city: "City",
    total: "Total",
    paid: "Paid",
    created: "Created",
    note: "Note",
    found: (count: string, total: string) => `${count} of ${total} rows`,
    names: ["Anna Bell", "Liam Ortiz", "Maria Cotton", "Paul Novak"],
    cities: ["Leeds", "Porto", "Ghent", "Turin", "Brno"],
    notes: ["Call ahead", "", "Leave at the door", "", "A present"],
  },
};

type Order = {
  id: number;
  customer: string;
  city: string;
  total: number;
  paid: boolean;
  created: string;
  note: string;
};

const fields = [
  { id: "customer", type: "text" },
  { id: "city", type: "text" },
  { id: "total", type: "number" },
  { id: "paid", type: "boolean" },
  { id: "created", type: "date" },
  { id: "note", type: "text" },
] as const;

const initial: TableFilter = {
  match: "all",
  conditions: [
    { id: "a", column: "total", operator: "greater", value: "400" },
    { id: "b", column: "paid", operator: "equals", value: "true" },
  ],
};

export function FilterBuilderDemo() {
  const { code, number } = useLocale();
  const text = code.startsWith("ru") ? strings.ru : strings.en;
  const [filter, setFilter] = useState(initial);

  const orders = useMemo(() => {
    const pick = (list: string[], i: number) => list[i % list.length]!;
    return Array.from({ length: 240 }, (_, i): Order => ({
      id: 1001 + i,
      customer: pick(text.names, i * 3 + 1),
      city: pick(text.cities, i * 2),
      total: ((i * 37) % 90) * 10 + 90,
      paid: i % 7 !== 0,
      created: new Date(Date.UTC(2026, 11, 30) - (i % 60) * 86_400_000)
        .toISOString()
        .slice(0, 10),
      note: pick(text.notes, i),
    }));
  }, [text]);

  // The names are shown, the ids stay: the filter survives a language switch.
  const columns = useMemo(
    () => fields.map((field) => ({ ...field, name: text[field.id] })),
    [text],
  );
  // Memoized, so that the table is not rebuilt on every render.
  const found = useMemo(
    () =>
      filterRows(
        orders,
        filter,
        columns,
        (order, column) => order[column.id],
      ),
    [orders, filter, columns],
  );
  const result = useMemo(
    () => ({
      columns: columns.map((column) => column.name),
      rows: found.map((order) => columns.map(({ id }) => order[id])),
    }),
    [found, columns],
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3">
      <FilterBuilder
        columns={columns}
        value={filter}
        onChange={setFilter}
        summary={text.found(number(found.length), number(orders.length))}
      />
      <div className="card-surface overflow-hidden bg-panel pb-1">
        {found.length ? (
          <QueryResultTable label={text.orders} result={result} />
        ) : (
          <NothingFound
            size="compact"
            onReset={() => setFilter(emptyFilter())}
          />
        )}
      </div>
    </div>
  );
}
