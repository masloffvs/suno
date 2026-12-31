import type { ComponentProps } from "react";
export function IconButton({
  label,
  type = "button",
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      className="inline-grid size-6 shrink-0 place-items-center rounded text-muted hover:bg-line hover:text-ink disabled:opacity-40"
      {...props}
    />
  );
}
