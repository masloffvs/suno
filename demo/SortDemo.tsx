import {
  Badge,
  DataTable,
  Pagination,
  Panel,
  usePagination,
  useSort,
  type Column,
} from "../src";
import type { Row } from "./rows";

const number = new Intl.NumberFormat("ru-RU");
const columns: Column<Row>[] = [
  {
    id: "id",
    title: "ID",
    width: 64,
    sortBy: (row) => row.id,
    cell: (row) => <span className="leading-6 text-muted">{row.id}</span>,
  },
  {
    id: "name",
    title: "Название",
    sortBy: (row) => row.name,
    cell: (row) => <span className="font-medium">{row.name}</span>,
  },
  {
    id: "goal",
    title: "Цель",
    width: 96,
    sortBy: (row) => row.goal,
    cell: (row) => row.goal,
  },
  {
    id: "status",
    title: "Статус",
    width: 104,
    // Active ones first.
    sortBy: (row) => !row.active,
    cell: (row) => (
      <Badge active={row.active}>{row.active ? "Активна" : "На паузе"}</Badge>
    ),
  },
  {
    id: "clicks",
    title: "Клики",
    width: 96,
    align: "end",
    sortBy: (row) => row.clicks,
    cell: (row) => number.format(row.clicks),
  },
];

/** Pages of a sorted list: the sorting has to happen before the paging. */
export function SortDemo({ rows }: { rows: Row[] }) {
  const { sorted, sort, toggle } = useSort(rows, columns, {
    id: "clicks",
    direction: "descending",
  });
  const pages = usePagination(sorted);
  return (
    <Panel title="Кампании">
      <DataTable
        label="Кампании с сортировкой"
        items={pages.pageItems}
        itemKey={(row) => row.id}
        columns={columns}
        minWidth={520}
        sort={sort}
        onSort={(id) => {
          toggle(id);
          pages.setPage(1);
        }}
      />
      <Pagination
        page={pages.page}
        pageSize={pages.pageSize}
        total={pages.total}
        onPageChange={pages.setPage}
        onPageSizeChange={pages.setPageSize}
      />
    </Panel>
  );
}
