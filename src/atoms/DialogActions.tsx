import type { ReactNode } from "react";

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-2 p-3">{children}</div>;
}
