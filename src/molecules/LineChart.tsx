import { scaleLinear } from "d3-scale";
import { area as areaShape, curveMonotoneX, line as lineShape } from "d3-shape";
import { useId } from "react";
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
import {
  useSeriesTween,
  type Place,
  type SeriesPoint,
} from "../hooks/use-series-tween";
import { useLocale } from "../i18n";

const LEFT = 40,
  RIGHT = 10,
  TOP = 8,
  BOTTOM = 22;

const place: Place = (i, count) => (count > 1 ? i / (count - 1) : 0.5);

/**
 * Where the dot of a series goes: on its point, or, while newer points are
 * still arriving, where the line crosses the right edge.
 */
function tip(points: SeriesPoint[], s: number, active: number | null) {
  let i =
    active === null
      ? points.findLastIndex((p) => Number.isFinite(p.values[s]))
      : points.findIndex((p) => p.index === active);
  if (active === null) while (i > 0 && points[i - 1].u > 1) i--;
  const point = points[i];
  if (!point || !Number.isFinite(point.values[s])) return null;
  const { u } = point,
    value = point.values[s];
  const previous = points[i - 1];
  if (u <= 1 || !previous || !Number.isFinite(previous.values[s]))
    return { u, value };
  const share = (1 - previous.u) / (u - previous.u);
  return {
    u: 1,
    value: previous.values[s] + (value - previous.values[s]) * share,
  };
}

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
  const scale = scaleLinear()
    .domain([Math.min(0, ...all), Math.max(0, ...all) || 1])
    .nice(4)
    .range([height - BOTTOM, TOP]);
  const max = scale.domain()[1];
  const frame = useSeriesTween({
    labels,
    series,
    domain: scale.domain(),
    place,
  });
  const y = scaleLinear()
    .domain([frame.low, frame.high])
    .range([height - BOTTOM, TOP]);
  // Gridlines of the new scale, each shown once the moving axis reaches it.
  const slack = (frame.high - frame.low) / 1000;
  const ticks = scale
    // A low chart has room for fewer gridlines.
    .ticks(height < 140 ? 2 : 4)
    .filter(
      (tick) => tick >= frame.low - slack && tick <= frame.high + slack,
    );
  const inner = Math.max(0, width - LEFT - RIGHT);
  const across = (u: number) => LEFT + u * inner;
  const x = (i: number) => across(place(i, labels.length));
  const clip = useId();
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
              <clipPath id={clip}>
                <rect
                  x={LEFT - 1}
                  width={inner + 2}
                  height={height - BOTTOM + 2}
                />
              </clipPath>
              {ticks.map((tick) => (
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
              {frame.points.map(
                ({ label: text, u, seq }) =>
                  u >= 0 &&
                  u <= 1.001 &&
                  seq % every === 0 && (
                    <text
                      key={seq}
                      x={across(u)}
                      y={height - 6}
                      textAnchor={
                        across(u) < LEFT + 20
                          ? "start"
                          : across(u) > width - 28
                            ? "end"
                            : "middle"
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
              {frame.names.map((name, s) => {
                const color = seriesColor(s, frame.names.length);
                const shape = lineShape<SeriesPoint>()
                  .defined((p) => Number.isFinite(p.values[s]))
                  .x((p) => across(p.u))
                  .y((p) => y(p.values[s]))
                  .curve(curveMonotoneX);
                const under = areaShape<SeriesPoint>()
                  .defined((p) => Number.isFinite(p.values[s]))
                  .x((p) => across(p.u))
                  .y0(y(0))
                  .y1((p) => y(p.values[s]))
                  .curve(curveMonotoneX);
                const dot = tip(frame.points, s, active);
                return (
                  <g key={name}>
                    <g clipPath={`url(#${clip})`}>
                      {area && (
                        <path
                          d={under(frame.points) ?? ""}
                          fill={color}
                          opacity={0.12}
                        />
                      )}
                      <path
                        d={shape(frame.points) ?? ""}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                    {dot && dot.u >= 0 && dot.u <= 1 && (
                      <circle
                        cx={across(dot.u)}
                        cy={y(dot.value)}
                        r={4}
                        fill={color}
                        strokeWidth={2}
                        className="stroke-panel"
                      />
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
