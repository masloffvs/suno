import type { ReactNode } from "react";

export type HealthState = "up" | "degraded" | "down" | "unknown";

/** One bar of an uptime strip: a check, or a period such as a day. */
export type UptimePoint = {
  /** When it began: milliseconds, or a date the browser can parse. */
  time: number | string;
  state: HealthState;
  /** Share of the period the service answered, from 0 to 1. */
  uptime?: number;
  latencyMs?: number;
  /** What happened, such as the error. */
  note?: string;
};

export type ServiceHealth = {
  id: string;
  name: string;
  state: HealthState;
  description?: string;
  /** A picture before the name, such as DriverLogo. */
  art?: ReactNode;
  /** How long the last check took. */
  latencyMs?: number;
  /** From 0 to 1. Without it, it is counted from `history`. */
  uptime?: number;
  /** Oldest first, each with its own `time`. */
  history?: readonly UptimePoint[];
  /** When it was last checked. */
  checkedAt?: number | string;
  /** What is wrong, in the words of the server or the driver. */
  message?: string;
};

/**
 * The share of the time the service answered, over the periods that are known.
 * A degraded one still answers. Undefined if nothing is known.
 */
export function uptimeShare(
  history: readonly UptimePoint[],
): number | undefined {
  let sum = 0,
    count = 0;
  for (const point of history) {
    if (point.uptime === undefined && point.state === "unknown") continue;
    sum += point.uptime ?? (point.state === "down" ? 0 : 1);
    count++;
  }
  return count ? sum / count : undefined;
}

/** From the worst to the best; what is not known is worse than being up. */
const severity: readonly HealthState[] = ["down", "degraded", "unknown", "up"];

/** The state that stands for several services at once. */
export function worstState(states: readonly HealthState[]): HealthState {
  return severity.find((state) => states.includes(state)) ?? "unknown";
}
