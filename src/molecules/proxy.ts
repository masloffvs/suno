import type { HealthState } from "./health";

export type ProxyProtocol = "http" | "https" | "socks4" | "socks5";
export const proxyProtocols: readonly ProxyProtocol[] = [
  "http",
  "https",
  "socks4",
  "socks5",
];

/** Where a proxy is and what it asks for. */
export type ProxyEndpoint = {
  protocol: ProxyProtocol;
  host: string;
  port: number;
  username?: string;
  password?: string;
};

export type ProxyAnonymity = "elite" | "anonymous" | "transparent";

/** A proxy in a list, with what the last check found. */
export type ProxyServer = ProxyEndpoint & {
  id: string;
  state: HealthState;
  /** Two letters, such as "DE". */
  country?: string;
  latencyMs?: number;
  /** In milliseconds. */
  checkedAt?: number;
  /** The address sites see. */
  externalIp?: string;
  anonymity?: ProxyAnonymity;
  /** Why the last check failed. */
  error?: string;
};

export type ProxyFormat = "url" | "hostFirst" | "userFirst" | "curl";

const schemes: Record<string, ProxyProtocol> = {
  http: "http",
  https: "https",
  socks4: "socks4",
  socks4a: "socks4",
  socks: "socks5",
  socks5: "socks5",
  socks5h: "socks5",
};

const portOf = (text: string) => {
  const port = /^\d{1,5}$/.test(text) ? Number(text) : 0;
  return port >= 1 && port <= 65535 ? port : 0;
};
const isHost = (text: string) =>
  /^(\[[0-9a-fA-F:.]+\]|[a-zA-Z0-9_.-]+)$/.test(text);

/** Splits at colons, but not inside the brackets of an IPv6 address. */
function fields(text: string) {
  const found: string[] = [];
  let rest = text;
  for (;;) {
    const [whole, field, colon] = /^(\[[^\]]*\]|[^:]*)(:?)/.exec(rest)!;
    if (!colon) return [...found, rest];
    found.push(field);
    rest = rest.slice(whole.length);
  }
}

/** "host:port" or nothing. */
function address(text: string) {
  const [host = "", port = "", ...more] = fields(text);
  const number = portOf(port);
  return !more.length && number && isHost(host)
    ? { host, port: number }
    : undefined;
}

function decode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * Reads a proxy written the ways sellers write them: `host:port`,
 * `host:port:user:pass`, `user:pass:host:port`, `user:pass@host:port`,
 * `host:port@user:pass`, each with or without `socks5://`.
 * Null when it is none of these.
 */
export function parseProxy(
  text: string,
  fallback: ProxyProtocol = "http",
): ProxyEndpoint | null {
  let rest = text.trim();
  let protocol = fallback;
  const scheme = /^([a-z0-9]+):\/\//i.exec(rest);
  if (scheme) {
    const known = schemes[scheme[1].toLowerCase()];
    if (!known) return null;
    protocol = known;
    rest = rest.slice(scheme[0].length).replace(/\/$/, "");
  }
  if (!rest || /\s/.test(rest)) return null;

  const login = (value: string, encoded: boolean) => {
    const colon = value.indexOf(":");
    const username = colon < 0 ? value : value.slice(0, colon);
    const password = colon < 0 ? "" : value.slice(colon + 1);
    return {
      username: encoded ? decode(username) : username,
      password: encoded ? decode(password) : password,
    };
  };

  // A password may hold an "@", so the last one divides the two halves.
  const at = rest.lastIndexOf("@");
  if (at >= 0) {
    const right = address(rest.slice(at + 1));
    if (right)
      return {
        protocol,
        ...right,
        ...login(rest.slice(0, at), Boolean(scheme)),
      };
    const first = rest.indexOf("@");
    const left = address(rest.slice(0, first));
    if (left)
      return { protocol, ...left, ...login(rest.slice(first + 1), false) };
    // Otherwise the "@" is part of a password between colons.
  }

  const all = fields(rest);
  if (all.length === 2) {
    const plain = address(rest);
    return plain ? { protocol, ...plain } : null;
  }
  if (all.length < 4) return null;
  if (portOf(all[1]) && isHost(all[0]))
    return {
      protocol,
      host: all[0],
      port: portOf(all[1]),
      username: all[2],
      password: all.slice(3).join(":"),
    };
  const port = portOf(all.at(-1)!);
  const host = all.at(-2)!;
  return port && isHost(host)
    ? {
        protocol,
        host,
        port,
        username: all[0],
        password: all.slice(1, -2).join(":"),
      }
    : null;
}

/** What makes two entries the same proxy. */
export const proxyKey = (proxy: ProxyEndpoint) =>
  `${proxy.protocol}://${proxy.username ?? ""}@${proxy.host.toLowerCase()}:${proxy.port}`;

export type ProxyLine = {
  /** Counted from 1, empty lines included. */
  line: number;
  text: string;
  proxy?: ProxyEndpoint;
  problem?: "format" | "duplicate";
};

/** One entry for every line that says something; `#` starts a comment. */
export function parseProxyList(
  text: string,
  fallback: ProxyProtocol = "http",
  existing: readonly ProxyEndpoint[] = [],
): ProxyLine[] {
  const seen = new Set(existing.map(proxyKey));
  const result: ProxyLine[] = [];
  text.split("\n").forEach((raw, i) => {
    const value = raw.trim();
    if (!value || value.startsWith("#")) return;
    const proxy = parseProxy(value, fallback) ?? undefined;
    const key = proxy && proxyKey(proxy);
    result.push({
      line: i + 1,
      text: value,
      proxy,
      problem: !key ? "format" : seen.has(key) ? "duplicate" : undefined,
    });
    if (key) seen.add(key);
  });
  return result;
}

export function formatProxy(
  proxy: ProxyEndpoint,
  format: ProxyFormat = "url",
): string {
  const { protocol, host, port, username, password = "" } = proxy;
  const at = `${host}:${port}`;
  const url = username
    ? `${protocol}://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${at}`
    : `${protocol}://${at}`;
  if (format === "url") return url;
  if (format === "curl")
    return `curl -x '${url.replaceAll("'", "%27")}' https://api.ipify.org`;
  if (!username) return at;
  return format === "hostFirst"
    ? `${at}:${username}:${password}`
    : `${username}:${password}@${at}`;
}
