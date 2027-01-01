import { useState } from "react";
import {
  activityWidget,
  formatBytes,
  storageWidget,
  useLocale,
  type Column,
  type Widget,
} from "../src";

type Written = { table: string; project: string; written: number };
type Stored = { table: string; project: string; rows: number; bytes: number };

const MB = 1024 ** 2,
  GB = 1024 ** 3;
const number = new Intl.NumberFormat("ru-RU");

const writtenColumns: Column<Written>[] = [
  {
    id: "project",
    title: "Проект",
    priority: -1,
    sortBy: (r) => r.project,
    cell: (r) => r.project,
  },
  {
    id: "table",
    title: "Таблица",
    priority: 1,
    sortBy: (r) => r.table,
    cell: (r) => r.table,
  },
  {
    id: "written",
    title: "Записано",
    priority: 1,
    width: 100,
    align: "end",
    sortBy: (r) => r.written,
    cell: (r) => number.format(r.written),
  },
];
const storedColumns: Column<Stored>[] = [
  {
    id: "project",
    title: "Проект",
    priority: -1,
    width: 100,
    sortBy: (r) => r.project,
    cell: (r) => r.project,
  },
  {
    id: "table",
    title: "Таблица",
    priority: 1,
    sortBy: (r) => r.table,
    cell: (r) => r.table,
  },
  {
    id: "rows",
    title: "Записей",
    width: 100,
    align: "end",
    sortBy: (r) => r.rows,
    cell: (r) => number.format(r.rows),
  },
  {
    id: "bytes",
    title: "Объём",
    priority: 1,
    width: 90,
    align: "end",
    sortBy: (r) => r.bytes,
    cell: (r) => formatBytes(r.bytes, (v, o) => v.toLocaleString("ru-RU", o)),
  },
];

const written: Written[] = [
  { project: "Витрина", table: "ad_metrics", written: 95 },
  { project: "Склад", table: "detections", written: 4 },
  { project: "Склад", table: "door_requests", written: 4 },
  { project: "Склад", table: "faces", written: 4 },
];
const stored: Stored[] = [
  { project: "Витрина", table: "channel_posts", rows: 3080878, bytes: 1434 * MB },
  { project: "Витрина", table: "audience", rows: 575186, bytes: 43 * MB },
  { project: "Витрина", table: "messages", rows: 21708, bytes: 18 * MB },
  { project: "Витрина", table: "observations", rows: 216704, bytes: 15 * MB },
  { project: "Склад", table: "detections", rows: 5883, bytes: 1.1 * MB },
  { project: "Склад", table: "faces", rows: 5204, bytes: 0.7 * MB },
];

const times = Array.from(
  { length: 20 },
  (_, i) => "03:" + String(i * 3).padStart(2, "0"),
);
const spikes = (at: Record<number, number>) => times.map((_, i) => at[i] ?? 0);

/** The two ready widgets of the kit, filled with made-up data. */
export function useReportWidgets(): Widget[] {
  const { code } = useLocale();
  const [period, setPeriod] = useState("hour");
  const [project, setProject] = useState("all");
  const ru = code === "ru";
  const shown = (name: string) => project === "all" || project === name;
  const series = [
    { label: "Склад", values: spikes({ 3: 2, 9: 3, 16: 3, 18: 2 }) },
    { label: "Витрина", values: spikes({ 3: 22, 12: 22, 17: 22, 19: 22 }) },
  ].filter((item) => shown(item.label));

  return [
    activityWidget<Written>({
      id: "activity",
      title: ru ? "Запись и чтение" : "Writes and reads",
      filters: [
        {
          label: "Период",
          value: period,
          onChange: setPeriod,
          options: [
            { value: "hour", label: "Последний час" },
            { value: "day", label: "Сутки" },
          ],
        },
        {
          label: "Проект",
          value: project,
          onChange: setProject,
          options: [
            { value: "all", label: "Все проекты" },
            { value: "Витрина", label: "Витрина" },
            { value: "Склад", label: "Склад" },
          ],
        },
      ],
      charts: [
        { title: "Записано", labels: times, series },
        { title: "Прочитано", labels: times, series: [] },
      ],
      table: {
        label: "Записано по таблицам",
        items: written.filter((r) => shown(r.project)),
        itemKey: (r) => r.table,
        columns: writtenColumns,
        defaultSort: { id: "written", direction: "descending" },
      },
    }),
    storageWidget<Stored>({
      id: "storage",
      title: ru ? "Место на дисках" : "Disk space",
      disks: [
        { name: "Системный диск", used: 74 * GB, total: 83 * GB },
        { name: "shard001", used: 17 * GB, total: 316 * GB },
        { name: "media001", used: 11 * GB, total: 210 * GB },
      ],
      parts: [
        { label: "Таблицы", bytes: 1.5 * GB },
        { label: "Файлы", bytes: 37 * MB },
        { label: "Postgres", bytes: 44 * MB },
        { label: "Логи", bytes: 36 * MB },
      ],
      highlight: { label: "Данные проектов", bytes: 1.6 * GB },
      table: {
        label: "Объём по таблицам",
        items: stored,
        itemKey: (r) => r.project + r.table,
        columns: storedColumns,
        defaultSort: { id: "bytes", direction: "descending" },
        pageSize: 5,
      },
    }),
  ];
}
