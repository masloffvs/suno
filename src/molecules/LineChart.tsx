import { scaleLinear } from "d3-scale";
import { area as areaShape, curveMonotoneX, line as lineShape } from "d3-shape";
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
  RIGHT = 10,
  TOP = 8,
  BOTTOM = 22;

export function LineChart({
  labels,
  series,
  label,
  area = false,
  height = 220,
  format,
}: {
  labels: string[];
  series: ChartSeries[];
  /** Accessible name of the chart. */
  label: string;
  area?: boolean;
  height?: number;
  format?: (value: number) => string;
}) {
  const [ref, width] = useWidth();
  const locale = useLocale();
  const print = format ?? locale.number;
  const { active, setIndex, onKeyDown } = useActiveIndex(labels.length);
  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  const y = scaleLinear()
    .domain([Math.min(0, ...all), Math.max(0, ...all) || 1])
    .nice(4)
    .range([height - BOTTOM, TOP]);
  const max = y.domain()[1];
  const inner = Math.max(0, width - LEFT - RIGHT);
  const x = (i: number) =>
    LEFT + (labels.length > 1 ? (i / (labels.length - 1)) * inner : inner / 2);
  const path = lineShape<number>()
    .defined(Number.isFinite)
    .x((_, i) => x(i))
    .y((v) => y(v))
    .curve(curveMonotoneX);
  const fill = areaShape<number>()
    .defined(Number.isFinite)
    .x((_, i) => x(i))
    .y0(y(0))
    .y1((v) => y(v))
    .curve(curveMonotoneX);
  // Keep axis labels about 56px apart, whatever the number of points.
  const every = Math.max(1, Math.ceil(labels.length / Math.max(1, inner / 56)));

  return (
    <div>
      <ChartLegend series={series} line />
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
            const i = Math.round(
              ((px - LEFT) / Math.max(1, inner)) * (labels.length - 1),
            );
            setIndex(Math.min(labels.length - 1, Math.max(0, i)));
          }}
        >
          {width > 0 && (
            <>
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
              {labels.map(
                (text, i) =>
                  i % every === 0 && (
                    <text
                      key={i}
                      x={x(i)}
                      y={height - 6}
                      textAnchor={
                        i === 0 ? "start" : x(i) > width - 28 ? "end" : "middle"
                      }
                      className="fill-muted text-[11px]"
                    >
                      {text}
                    </text>
                  ),
              )}
              {active !== null && (
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1={TOP}
                  y2={height - BOTTOM}
                  className="stroke-muted"
                />
              )}
              {series.map((item, s) => {
                const color = seriesColor(s, series.length);
                const last = item.values.findLastIndex(Number.isFinite);
                const dots = [active ?? last];
                return (
                  <g key={item.label}>
                    {area && (
                      <path
                        d={fill(item.values) ?? ""}
                        fill={color}
                        opacity={0.12}
                      />
                    )}
                    <path
                      d={path(item.values) ?? ""}
                      fill="none"
                      stroke={color}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {dots.map(
                      (i) =>
                        Number.isFinite(item.values[i]) && (
                          <circle
                            key="dot"
                            cx={x(i)}
                            cy={y(item.values[i])}
                            r={4}
                            fill={color}
                            strokeWidth={2}
                            className="stroke-panel"
                          />
                        ),
                    )}
                  </g>
                );
              })}
            </>
          )}
        </svg>
        {active !== null && (
          <ChartTooltip x={x(active)} width={width}>
            <p className="mb-0.5 text-muted">{labels[active]}</p>
            {series.map((item, s) => (
              <TooltipRow
                key={item.label}
                color={seriesColor(s, series.length)}
                label={item.label}
                value={
                  Number.isFinite(item.values[active])
                    ? print(item.values[active])
                    : "—"
                }
              />
            ))}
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
