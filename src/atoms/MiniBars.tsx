type Props = {
  values: number[];
  highlighted?: boolean[];
  height?: number;
  tone?: "light" | "dark";
};
const BAR = 4;

export function MiniBars({
  values,
  highlighted,
  height = 40,
  tone = "dark",
}: Props) {
  const step = Math.min(10, 60 / Math.max(1, values.length));
  const max = Math.max(1, ...values);
  return (
    <svg
      width={Math.max(0, values.length - 1) * step + BAR}
      height={height}
      aria-hidden="true"
    >
      {values.map((value, i) => {
        // The smallest value is still a round dot, not a squashed one.
        const size = BAR + (height - BAR) * Math.max(0, value / max);
        const on = highlighted?.[i] ?? true;
        return (
          <rect
            key={i}
            x={i * step}
            y={height - size}
            width={BAR}
            height={size}
            rx={BAR / 2}
            className={
              on
                ? tone === "dark"
                  ? "fill-accent"
                  : "fill-leaf"
                : "fill-current opacity-25"
            }
          />
        );
      })}
    </svg>
  );
}
