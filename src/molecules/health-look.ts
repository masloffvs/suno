/* What the health components share and an app does not need. */
import { useState } from "react";
import { CircleCheck, CircleDashed, OctagonX, TriangleAlert } from "lucide-react";
import type { Locale } from "../i18n";
import type { HealthState } from "./health";

/** Each state has its own shape, and its own height in a strip of bars. */
export const healthLooks = {
  up: {
    Icon: CircleCheck,
    text: "text-success",
    tint: "bg-success/12",
    bar: "h-full bg-success/65",
    slot: "",
  },
  degraded: {
    Icon: TriangleAlert,
    text: "text-warning",
    tint: "bg-warning/12",
    bar: "h-[62%] bg-warning/85",
    slot: "bg-warning/12",
  },
  down: {
    Icon: OctagonX,
    text: "text-danger",
    tint: "bg-danger/12",
    bar: "h-[34%] bg-danger",
    slot: "bg-danger/18",
  },
  unknown: {
    Icon: CircleDashed,
    text: "text-muted",
    tint: "bg-muted/12",
    bar: "h-1 bg-muted/45",
    slot: "",
  },
} satisfies Record<HealthState, object>;

export function formatLatency(ms: number, number: Locale["number"]) {
  const slow = ms >= 1000;
  return number(slow ? ms / 1000 : ms, {
    style: "unit",
    unit: slow ? "second" : "millisecond",
    maximumFractionDigits: slow ? 2 : ms < 10 ? 1 : 0,
  });
}

/** Rounded down, so that anything short of all the time never reads as 100%. */
export function formatUptime(share: number, number: Locale["number"]) {
  const whole = Math.min(1, Math.max(0, share)) * 10_000;
  return number(Math.floor(whole + 1e-6) / 10_000, {
    style: "percent",
    maximumFractionDigits: 2,
  });
}

/**
 * The words for a live region around a check: silent until one has run, so
 * that opening a page reads out nothing.
 */
export function useCheckNews(checking: boolean, busy: string, result: string) {
  const [ran, setRan] = useState(false);
  if (checking && !ran) setRan(true);
  return checking ? busy : ran ? result : "";
}
