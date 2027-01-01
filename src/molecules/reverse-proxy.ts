import type { HealthState } from "./health";

/** Requests for a host and path go to an upstream. */
export type ProxyRoute = {
  id: string;
  host: string;
  /** Starts with "/". */
  path: string;
  /** The name of an upstream, or an address. */
  upstream: string;
  enabled: boolean;
  tls: boolean;
  forceHttps: boolean;
  websockets: boolean;
  /** Cuts `path` off before the request is passed on. */
  stripPrefix: boolean;
  /** What the server knows about it. */
  state?: HealthState;
};

export type Balancing = "round-robin" | "least-connections" | "ip-hash";

export type Backend = {
  id: string;
  address: string;
  weight: number;
  enabled: boolean;
  /** Gets requests only when no other backend can. */
  backup?: boolean;
  state?: HealthState;
  connections?: number;
};

export type Upstream = {
  name: string;
  balancing: Balancing;
  /** The path asked to learn whether a backend is alive. */
  healthPath: string;
  backends: Backend[];
};

export type Certificate = {
  id: string;
  domain: string;
  issuer?: string;
  /** In milliseconds. */
  expiresAt: number;
  autoRenew: boolean;
  /** Why the last renewal failed. */
  error?: string;
};

export type RateUnit = "second" | "minute" | "hour";
export type RateKey = "ip" | "header" | "route";

export type RateLimit = {
  id: string;
  path: string;
  requests: number;
  per: RateUnit;
  /** How many more may arrive at once. */
  burst: number;
  by: RateKey;
  /** With `by: "header"`: which one. */
  header?: string;
  enabled: boolean;
};

export type RouteProblems = {
  host?: "missing" | "format" | "taken";
  path?: "format";
  upstream?: "missing";
};

/** What stops a route from being saved. An empty object: nothing. */
export function routeProblems(
  route: ProxyRoute,
  others: readonly ProxyRoute[] = [],
): RouteProblems {
  const problems: RouteProblems = {};
  const host = route.host.trim().toLowerCase();
  if (!host) problems.host = "missing";
  // A name, or a wildcard for one level of it.
  else if (!/^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(host))
    problems.host = "format";
  else if (
    others.some(
      (other) =>
        other.id !== route.id &&
        other.host.toLowerCase() === host &&
        other.path === route.path,
    )
  )
    problems.host = "taken";
  if (!/^\/[^\s?#]*$/.test(route.path)) problems.path = "format";
  if (!route.upstream.trim()) problems.upstream = "missing";
  return problems;
}

/**
 * The share of the requests each backend gets, by id. Disabled and dead ones
 * get none; backups only count when nothing else is left.
 */
export function trafficShare(
  backends: readonly Backend[],
): Record<string, number> {
  const able = backends.filter(
    (b) => b.enabled && b.state !== "down" && b.weight > 0,
  );
  const first = able.filter((b) => !b.backup);
  const used = first.length ? first : able;
  const sum = used.reduce((total, b) => total + b.weight, 0);
  return Object.fromEntries(
    backends.map((b) => [b.id, used.includes(b) ? b.weight / sum : 0]),
  );
}

const DAY = 86_400_000;

/** Whole days until a certificate runs out; negative once it has. */
export const daysLeft = (expiresAt: number, now: number) =>
  Math.floor((expiresAt - now) / DAY);

export type CertificateState = "ok" | "soon" | "expired";

/** "soon" is within two weeks. */
export function certificateState(
  expiresAt: number,
  now: number,
): CertificateState {
  if (expiresAt <= now) return "expired";
  return daysLeft(expiresAt, now) < 14 ? "soon" : "ok";
}
