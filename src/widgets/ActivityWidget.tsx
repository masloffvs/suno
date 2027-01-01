import { Activity } from "lucide-react";
import { Sparkline } from "../atoms/Sparkline";
import { useLocale } from "../i18n";
import { BarChart } from "../molecules/BarChart";
import type { ChartSeries } from "../molecules/chart";
import { Filters, type Filter } from "../molecules/Filters";
import { clamp, type Fit } from "../molecules/fit";
import {
  MIN_TABLE_HEIGHT,
  PagedTable,
  tableHeight,
  type PagedTableProps,
} from "../molecules/PagedTable";
import { Section } from "../molecules/Section";
import type { Widget } from "../templates/WidgetLayout";

export type ActivityChart = {
  title: string;
  labels: string[];
  series: ChartSeries[];
  format?: (value: number) => string;
};

export type ActivityReportProps<T> = {
  filters?: readonly Filter[];
  /** Side by side while there is room. Each shows the total of its series. */
  charts: readonly ActivityChart[];
  table?: PagedTableProps<T>;
};

const sum = (chart: ActivityChart) =>
  chart.series
    .flatMap((item) => item.values)
    .reduce((total, value) => total + (value || 0), 0);
const hasData = (chart: ActivityChart) =>
  chart.series.some((item) => item.values.some((value) => value > 0));

const GAP = 12,
  TITLE = 24,
  LINE = 16,
  FILTERS = 30,
  CHART = 130;

function ActivityPanel({
  chart,
  height = 180,
}: {
  chart: ActivityChart;
  /** Of the drawing, without the title and the legend. */
  height?: number;
}) {
  const { title, labels, series, format } = chart;
  const { system, number } = useLocale();
  return (
    <Section
      title={title}
      extra={system.report.total((format ?? number)(sum(chart)))}
    >
      <BarChart
        label={title}
        labels={labels}
        series={series}
        format={format}
        height={height}
        stacked
      />
    </Section>
  );
}

/** A chart with nothing to draw takes a line, not half of the widget. */
function NoData({ chart }: { chart: ActivityChart }) {
  const { system } = useLocale();
  return (
    <p className="truncate px-1 text-xs text-muted">
      <b className="font-semibold text-ink">{chart.title}</b>
      {" · "}
      {system.report.noData}
    </p>
  );
}

/** For a small place: the totals, each with its trend while there is room. */
function Summary({
  charts,
  width,
  height,
}: Fit & { charts: readonly ActivityChart[] }) {
  const { number } = useLocale();
  // A title over a figure is 48px; the trend goes beside the figure.
  const count = Math.max(1, Math.floor((height + GAP) / (48 + GAP)));
  return (
    <div className="flex h-full flex-col justify-center gap-3 overflow-hidden px-1">
      {charts.slice(0, count).map((chart) => (
        <div key={chart.title}>
          <p className="truncate text-xs text-muted">{chart.title}</p>
          <div className="flex h-8 items-center justify-between gap-2">
            <b className="text-2xl font-medium tabular-nums">
              {(chart.format ?? number)(sum(chart))}
            </b>
            {width >= 180 && hasData(chart) && (
              <Sparkline
                values={chart.labels.map((_, i) =>
                  chart.series.reduce(
                    (total, item) => total + (item.values[i] || 0),
                    0,
                  ),
                )}
                width={Math.min(140, Math.round(width / 2))}
                height={32}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** What is shown, and how tall, in a place of that size. */
function plan<T>(
  { width, height }: Fit,
  filters: boolean,
  charts: readonly ActivityChart[],
  table: PagedTableProps<T> | undefined,
) {
  const filled = charts.filter(hasData);
  const body = height - (filters ? FILTERS + GAP : 0);
  // A wide widget has the table beside the charts.
  const wide = !!table && filled.length > 0 && width >= 720;
  const chartsWidth = wide ? Math.round((width - GAP) * 0.55) : width;
  const perRow = clamp(
    Math.floor((chartsWidth + GAP) / (280 + GAP)),
    1,
    Math.max(1, filled.length),
  );
  const lines = (charts.length - filled.length) * (LINE + GAP);
  let room = body - lines;
  let tableRoom = 0;
  if (table && wide) tableRoom = body;
  else if (table && !filled.length) tableRoom = room;
  else if (table && room - GAP - MIN_TABLE_HEIGHT >= CHART + TITLE) {
    // About half each; what a short table does not need goes to the charts.
    const chart = clamp(Math.round(room * 0.5), CHART + TITLE, 280);
    tableRoom = Math.max(
      MIN_TABLE_HEIGHT,
      Math.min(room - chart - GAP, tableHeight(table.items.length)),
    );
    room -= tableRoom + GAP;
  }
  const rows = clamp(
    Math.floor((room + GAP) / (CHART + TITLE + GAP)),
    1,
    Math.ceil(filled.length / perRow) || 1,
  );
  const shown = filled.slice(0, rows * perRow);
  const legend = shown.some((chart) => chart.series.length > 1) ? 24 : 0;
  // Charts left out are still named, with their totals.
  const hidden = filled.slice(shown.length);
  const block = (room - (rows - 1) * GAP - hidden.length * (LINE + GAP)) / rows;
  return {
    wide,
    chartsWidth,
    perRow,
    shown,
    hidden,
    // Beside a table or under it, a very tall chart says nothing more.
    chartHeight: clamp(Math.floor(block - TITLE - legend), 60, 360),
    table: tableRoom
      ? {
          width: wide ? width - GAP - chartsWidth : width,
          height: tableRoom,
        }
      : undefined,
  };
}

/**
 * What happened over time: filters, charts and a table of the details.
 *
 * Given `fit`, it shows what fits in that place: a wide one has the table
 * beside the charts, a low one no table, a small one only the totals.
 */
export function ActivityReport<T>({
  filters,
  charts,
  table,
  fit,
}: ActivityReportProps<T> & { fit?: Fit }) {
  const { system, number } = useLocale();
  const empty = charts.filter((chart) => !hasData(chart));

  if (!fit) {
    const filled = charts.filter(hasData);
    return (
      <div className="space-y-3">
        {filters && (
          // Stays in reach while the table below is scrolled.
          <div className="sticky top-0 z-10 bg-panel pb-1">
            <Filters items={filters} />
          </div>
        )}
        {filled.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-3">
            {filled.map((chart) => (
              <ActivityPanel key={chart.title} chart={chart} />
            ))}
          </div>
        )}
        {empty.map((chart) => (
          <NoData key={chart.title} chart={chart} />
        ))}
        {table && <PagedTable<T> {...table} />}
      </div>
    );
  }

  if (fit.height < 210 || fit.width < 250)
    return <Summary charts={charts} {...fit} />;

  const view = plan(fit, !!filters, charts, table);
  const blocks = (
    <div className="flex min-w-0 flex-col gap-3">
      {view.shown.length > 0 && (
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${view.perRow},minmax(0,1fr))`,
          }}
        >
          {view.shown.map((chart) => (
            <ActivityPanel
              key={chart.title}
              chart={chart}
              height={view.chartHeight}
            />
          ))}
        </div>
      )}
      {view.hidden.map((chart) => (
        <p key={chart.title} className="truncate px-1 text-xs text-muted">
          <b className="font-semibold text-ink">{chart.title}</b>
          {" · "}
          {system.report.total((chart.format ?? number)(sum(chart)))}
        </p>
      ))}
      {empty.map((chart) => (
        <NoData key={chart.title} chart={chart} />
      ))}
    </div>
  );
  const details = table && view.table && (
    <div className="min-w-0">
      <PagedTable<T> {...table} fit={view.table} />
    </div>
  );
  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {filters && (
        <div className="shrink-0">
          <Filters items={filters} />
        </div>
      )}
      {view.wide ? (
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `${view.chartsWidth}px minmax(0,1fr)`,
          }}
        >
          {blocks}
          {details}
        </div>
      ) : (
        <>
          {blocks}
          {details}
        </>
      )}
    </div>
  );
}

/** ActivityReport as a ready widget of WidgetLayout. */
export function activityWidget<T>({
  filters,
  charts,
  table,
  ...widget
}: ActivityReportProps<T> & Omit<Widget, "content">): Widget {
  return {
    icon: <Activity size={14} />,
    size: { w: 6, h: 8 },
    minSize: { w: 2, h: 2 },
    ...widget,
    content: (box) => (
      <ActivityReport<T>
        filters={filters}
        charts={charts}
        table={table}
        fit={box}
      />
    ),
  };
}
