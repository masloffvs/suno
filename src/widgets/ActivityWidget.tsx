import { Activity } from "lucide-react";
import { useLocale } from "../i18n";
import { BarChart } from "../molecules/BarChart";
import type { ChartSeries } from "../molecules/chart";
import { Filters, type Filter } from "../molecules/Filters";
import { PagedTable, type PagedTableProps } from "../molecules/PagedTable";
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

function ActivityPanel(chart: ActivityChart) {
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
        height={180}
        stacked
      />
    </Section>
  );
}

/** What happened over time: filters, charts and a table of the details. */
export function ActivityReport<T>({
  filters,
  charts,
  table,
}: ActivityReportProps<T>) {
  const { system } = useLocale();
  const filled = charts.filter(hasData);
  const empty = charts.filter((chart) => !hasData(chart));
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
            <ActivityPanel key={chart.title} {...chart} />
          ))}
        </div>
      )}
      {/* A chart with nothing to draw takes a line, not half of the widget. */}
      {empty.map((chart) => (
        <p key={chart.title} className="px-1 text-xs text-muted">
          <b className="font-semibold text-ink">{chart.title}</b>
          {" · "}
          {system.report.noData}
        </p>
      ))}
      {table && <PagedTable<T> {...table} />}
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
    minSize: { w: 4, h: 4 },
    ...widget,
    content: (
      <ActivityReport<T> filters={filters} charts={charts} table={table} />
    ),
  };
}
