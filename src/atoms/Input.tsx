import type { ComponentProps } from "react";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return (
    <input
      className={`suno-input h-7 w-full rounded-[10px] bg-paper px-2 text-xs ${className}`}
      {...props}
    />
  );
}
