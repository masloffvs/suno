import { scaleLinear } from "d3-scale";
import {
  ChartLegend,
  ChartTable,
  ChartTooltip,
  TooltipRow,
  formatTick,
  seriesColor,
  useActiveIndex,
  useWidth,
  type ChartSeries,
} from "./chart";
import { useLocale } from "../i18n";

const LEFT = 40,
  RIGHT = 4,
  TOP = 8,
  BOTTOM = 22,
  GAP = 2;

/** A column with a rounded top and a square foot on the baseline. */
function column(x: number, y: number, w: number, h: number, radius: number) {
  if (h <= 0) return "";
  const r = Math.min(radius, w / 2, h);
  return `M${x},${y + h}v${r - h}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${h - r}z`;
}

/** Grouped or stacked columns. Values below zero are drawn as zero. */
export function BarChart({
  labels,
  series,
  label,
  stacked = false,
  height = 220,
  format,
}: {
  labels: string[];
  series: ChartSeries[];
  /** Accessible name of the chart. */
  label: string;
  stacked?: boolean;
  height?: number;
  format?: (value: number) => string;
}) {
  const [ref, width] = useWidth();
  const locale = useLocale();
  const print = format ?? locale.number;
  const { active, setIndex, onKeyDown } = useActiveIndex(labels.length);
  const value = (s: number, i: number) => Math.max(0, series[s].values[i] || 0);
  const totals = labels.map((_, i) =>
    series.reduce((sum, _s, s) => sum + value(s, i), 0),
  );
  const peak = stacked
    ? Math.max(0, ...totals)
    : Math.max(
        0,
        ...labels.flatMap((_, i) => series.map((_s, s) => value(s, i))),
      );
  const y = scaleLinear()
    .domain([0, peak || 1])
    .nice(4)
    .range([height - BOTTOM, TOP]);
  const max = y.domain()[1];
  const inner = Math.max(0, width - LEFT - RIGHT);
  const band = inner / Math.max(1, labels.length);
  const columns = stacked ? 1 : Math.max(1, series.length);
  const bar = Math.max(
    1,
    Math.min(24, (band * 0.7 - (columns - 1) * GAP) / columns),
  );
  const group = columns * bar + (columns - 1) * GAP;
  const every = Math.max(1, Math.ceil(labels.length / Math.max(1, inner / 44)));
  const center = (i: number) => LEFT + band * (i + 0.5);

  return (
    <div>
      <ChartLegend series={series} />
      <div ref={ref} className="relative">
        <svg
          width="100%"
          height={height}
          role="img"
          aria-label={label}
          tabIndex={0}
          className="block touch-pan-y rounded-lg"
          onKeyDown={onKeyDown}
          onBlur={() => setIndex(null)}
          onPointerLeave={() => setIndex(null)}
          onPointerMove={(event) => {
            const px =
              event.clientX - event.currentTarget.getBoundingClientRect().left;
            const i = Math.floor((px - LEFT) / Math.max(1, band));
            setIndex(i >= 0 && i < labels.length ? i : null);
          }}
        >
          {width > 0 && (
            <>
              {active !== null && (
                <rect
                  x={LEFT + band * active}
                  y={TOP}
                  width={band}
                  height={height - BOTTOM - TOP}
                  rx={6}
                  className="fill-current opacity-5"
                />
              )}
              {y.ticks(4).map((tick) => (
                <g key={tick}>
                  <line
                    x1={LEFT}
                    x2={width - RIGHT}
                    y1={y(tick)}
                    y2={y(tick)}
                    className="stroke-line"
                  />
                  <text
                    x={LEFT - 8}
                    y={y(tick)}
                    dy="0.32em"
                    textAnchor="end"
                    className="fill-muted text-[11px] tabular-nums"
                  >
                    {formatTick(tick, max, locale)}
                  </text>
                </g>
              ))}
              {labels.map((text, i) => {
                const start = center(i) - group / 2;
                let base = height - BOTTOM;
                const top = series.findLastIndex((_s, s) => value(s, i) > 0);
                return (
                  <g key={i}>
                    {series.map((item, s) => {
                      const size = height - BOTTOM - y(value(s, i));
                      const foot = stacked ? base : height - BOTTOM;
                      base -= size;
                      // Segments of a stack are told apart by a 2px gap.
                      const gap = stacked && s !== top ? GAP : 0;
                      return (
                        <path
                          key={item.label}
                          d={column(
                            stacked ? start : start + s * (bar + GAP),
                            foot - size + gap,
                            bar,
                            size - gap,
                            stacked && s !== top ? 0 : 4,
                          )}
                          fill={seriesColor(s, series.length)}
                        />
                      );
                    })}
                    {i % every === 0 && (
                      <text
                        x={center(i)}
                        y={height - 6}
                        textAnchor="middle"
                        className="fill-muted text-[11px]"
                      >
                        {text}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          )}
        </svg>
        {active !== null && (
          <ChartTooltip x={center(active)} width={width}>
            <p className="mb-0.5 text-muted">{labels[active]}</p>
            {series.map((item, s) => (
              <TooltipRow
                key={item.label}
                color={seriesColor(s, series.length)}
                label={item.label}
                value={print(value(s, active))}
              />
            ))}
            {stacked && series.length > 1 && (
              <TooltipRow
                label={locale.system.chart.total}
                value={print(totals[active])}
              />
            )}
          </ChartTooltip>
        )}
      </div>
      <ChartTable
        caption={label}
        labels={labels}
        series={series}
        format={print}
      />
    </div>
  );
}
