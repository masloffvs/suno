import { betweenNumbers, useTween } from "../hooks/use-tween";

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
  const peak = Math.max(1, ...values);
  // Heights as shares of the tallest bar; a new bar grows from the floor.
  const next = values.map((value) => Math.max(0, value / peak));
  const shares = useTween(next, next.join(), betweenNumbers(0));
  return (
    <svg
      width={Math.max(0, values.length - 1) * step + BAR}
      height={height}
      aria-hidden="true"
    >
      {shares.map((share, i) => {
        // The smallest value is still a round dot, not a squashed one.
        const size = BAR + (height - BAR) * share;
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
