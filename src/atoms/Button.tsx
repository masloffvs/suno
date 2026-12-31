import type { ComponentProps } from "react";

const tones = {
  primary: "bg-accent text-forest",
  secondary: "text-ink",
  solid: "bg-forest text-white",
  danger: "bg-danger text-panel",
};

export function Button({
  tone = "primary",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { tone?: keyof typeof tones }) {
  return (
    <button
      type={type}
      data-tone={tone}
      className={`suno-button inline-flex h-7 items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium motion-safe:transition motion-safe:duration-100 disabled:opacity-40 ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
