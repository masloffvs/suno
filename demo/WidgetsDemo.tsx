import { useEffect, useState } from "react";
import { ChartLine, ChartNoAxesColumn, ListOrdered, Wallet } from "lucide-react";
import {
  ActionMenu,
  BarChart,
  Button,
  DonutChart,
  FitList,
  LineChart,
  Sparkline,
  Switch,
  WidgetLayout,
  type Widget,
  type WidgetPosition,
} from "../src";
import type { Row } from "./rows";
import { useReportWidgets } from "./report-widgets";

const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const visits = [420, 510, 480, 640, 720, 560, 610];
const orders = [180, 240, 210, 320, 380, 260, 290];

const initial: WidgetPosition[] = [
  { id: "activity", x: 0, y: 0, w: 6, h: 8 },
  { id: "storage", x: 6, y: 0, w: 6, h: 8 },
  { id: "total", x: 0, y: 8, w: 4, h: 2 },
  { id: "traffic", x: 4, y: 8, w: 8, h: 4 },
  { id: "top", x: 0, y: 10, w: 4, h: 4 },
  { id: "spend", x: 4, y: 12, w: 4, h: 4 },
  { id: "channels", x: 8, y: 12, w: 4, h: 4 },
];

const key = "suno.widgets.2";
function stored(): WidgetPosition[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(value) ? value : initial;
  } catch {
    return initial;
  }
}

export function WidgetsDemo({ rows }: { rows: Row[] }) {
  const [layout, setLayout] = useState(stored);
  const [editable, setEditable] = useState(true);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(layout));
    } catch {
      /* Session only */
    }
  }, [layout]);

  const total = rows.reduce((sum, row) => sum + row.clicks, 0);
  const top = [...rows].sort((a, b) => b.clicks - a.clicks);
  const reports = useReportWidgets();
  const widgets: Widget[] = [
    ...reports,
    {
      id: "total",
      title: "Всего кликов",
      icon: <ChartNoAxesColumn size={14} />,
      minSize: { w: 2, h: 2 },
      content: ({ width, height }) => {
        // A tall widget gives the trend a line of its own.
        const tall = height >= 140;
        const size = Math.round(
          Math.max(24, Math.min(64, width / 5, height * 0.4)),
        );
        return (
          <div
            className={`flex h-full overflow-hidden ${tall ? "flex-col justify-between" : "items-center justify-between gap-2"}`}
          >
            <p
              className="leading-none font-medium tabular-nums"
              style={{ fontSize: size }}
            >
              {total.toLocaleString("ru-RU")}
            </p>
            {(tall || width > 180) && (
              <Sparkline
                values={visits}
                width={tall ? width : 90}
                height={tall ? Math.min(160, height - size - 12) : 32}
              />
            )}
          </div>
        );
      },
    },
    {
      id: "traffic",
      title: "Посещения и заказы",
      icon: <ChartLine size={14} />,
      minSize: { w: 3, h: 2 },
      content: ({ height }) => (
        <LineChart
          label="Посещения и заказы по дням"
          labels={days}
          series={[
            { label: "Посещения", values: visits },
            { label: "Заказы", values: orders },
          ]}
          // The legend takes a line above the chart.
          height={height - 24}
        />
      ),
    },
    {
      id: "top",
      title: "Лидеры",
      icon: <ListOrdered size={14} />,
      minSize: { w: 2, h: 2 },
      content: ({ height }) => (
        <FitList items={top} itemKey={(row) => row.id} height={height}>
          {(row) => (
            <>
              <span className="mr-auto truncate pr-3">{row.name}</span>
              <b className="tabular-nums">
                {row.clicks.toLocaleString("ru-RU")}
              </b>
            </>
          )}
        </FitList>
      ),
    },
    {
      id: "spend",
      title: "Расходы",
      icon: <Wallet size={14} />,
      minSize: { w: 2, h: 2 },
      content: ({ height }) => (
        <BarChart
          label="Расходы по дням"
          labels={days}
          series={[{ label: "Расходы", values: orders }]}
          height={height}
        />
      ),
    },
    {
      id: "channels",
      title: "Каналы",
      minSize: { w: 2, h: 2 },
      content: (box) => (
        <DonutChart
          label="Клики по каналам"
          data={[
            { label: "Поиск", value: 540 },
            { label: "Соцсети", value: 320 },
            { label: "Письма", value: 180 },
          ]}
          fit={box}
        />
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-2">
          <Switch
            label="Редактирование"
            checked={editable}
            onChange={setEditable}
          />
          Редактирование
        </label>
        <Button
          tone="secondary"
          className="ml-auto"
          onClick={() => {
            setLayout(initial);
            setHidden([]);
          }}
        >
          Сбросить
        </Button>
      </div>
      <WidgetLayout
        label="Дашборд"
        widgets={widgets
          .filter((widget) => !hidden.includes(widget.id))
          .map((widget) => ({
            ...widget,
            actions: editable && (
              <ActionMenu
                label={"Действия: " + widget.title}
                actions={[
                  {
                    label: "Убрать",
                    tone: "danger",
                    onSelect: () => setHidden([...hidden, widget.id]),
                  },
                ]}
              />
            ),
          }))}
        layout={layout}
        onLayoutChange={setLayout}
        locked={!editable}
      />
    </div>
  );
}
