import type { ComponentProps } from "react";
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <select
      className={`suno-select h-7 rounded-[10px] bg-paper px-2 text-xs ${className}`}
      {...props}
    />
  );
}
