import { Panel, VirtualTable } from "../src";

const number = new Intl.NumberFormat("ru-RU");
const events = Array.from({ length: 100_000 }, (_, i) => ({
  id: i + 1,
  clicks: (i * 7919) % 9973,
}));

/** Shows that a list this long still scrolls: only visible rows exist. */
export function BigTable() {
  return (
    <Panel title={"Большой список · " + number.format(events.length) + " строк"}>
      <VirtualTable
        label="Большой список"
        items={events}
        itemKey={(event) => event.id}
        columns={3}
        maxHeight="40dvh"
        header={
          <tr className="bg-paper text-muted">
            <th className="w-24 py-1">№</th>
            <th>Переход</th>
            <th className="w-28">Клики</th>
          </tr>
        }
        row={(event) => (
          <>
            <td className="h-8 text-muted">{number.format(event.id)}</td>
            <td>Событие {event.id}</td>
            <td>{number.format(event.clicks)}</td>
          </>
        )}
      />
    </Panel>
  );
}
