import { DataTable, Panel, type Column } from "../src";

const number = new Intl.NumberFormat("ru-RU");
const events = Array.from({ length: 100_000 }, (_, i) => ({
  id: i + 1,
  clicks: (i * 7919) % 9973,
}));
const columns: Column<(typeof events)[number]>[] = [
  {
    id: "id",
    title: "№",
    width: 96,
    sortBy: (event) => event.id,
    cell: (event) => (
      <span className="leading-6 text-muted">{number.format(event.id)}</span>
    ),
  },
  { id: "name", title: "Переход", cell: (event) => "Событие " + event.id },
  {
    id: "clicks",
    title: "Клики",
    width: 112,
    align: "end",
    sortBy: (event) => event.clicks,
    cell: (event) => number.format(event.clicks),
  },
];

/** Shows that a list this long still scrolls and sorts. */
export function BigTable() {
  return (
    <Panel
      title={"Большой список · " + number.format(events.length) + " строк"}
    >
      <DataTable
        label="Большой список"
        items={events}
        itemKey={(event) => event.id}
        columns={columns}
        maxHeight="40dvh"
      />
    </Panel>
  );
}
