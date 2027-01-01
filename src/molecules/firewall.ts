export type FirewallAction = "allow" | "deny" | "reject";
export type FirewallDirection = "in" | "out";
export type FirewallProtocol = "any" | "tcp" | "udp" | "icmp";

/** Rules are read from the top, and the first one that matches decides. */
export type FirewallRule = {
  id: string;
  action: FirewallAction;
  direction: FirewallDirection;
  protocol: FirewallProtocol;
  /** An address, a subnet, `@name` of a set, or empty for any. */
  source: string;
  destination: string;
  /** Destination ports: "443", "80,443", "8000-8100"; empty for any. */
  ports: string;
  comment?: string;
  enabled: boolean;
  /** How many times it has matched. */
  hits?: number;
};

/** A named list of addresses, used in rules as `@name`. */
export type AddressSet = { id: string; name: string; addresses: string[] };

/** An address shut out ahead of every rule. */
export type FirewallBan = {
  id: string;
  address: string;
  reason?: string;
  bannedAt: number;
  /** Null: until somebody lifts it. */
  expiresAt: number | null;
};

export type FirewallDefaults = {
  enabled: boolean;
  /** What happens to a connection no rule speaks of. */
  incoming: "allow" | "deny";
  outgoing: "allow" | "deny";
  logBlocked: boolean;
};

export type Packet = {
  direction: FirewallDirection;
  protocol: Exclude<FirewallProtocol, "any">;
  source: string;
  destination: string;
  port: number;
};

/** A run of addresses of one family. */
export type AddressRange = { family: 4 | 6; from: bigint; to: bigint };

function ipv4(text: string) {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255) return null;
    value = (value << 8n) | BigInt(part);
  }
  return value;
}

function ipv6(text: string) {
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const groups = (half: string) => (half ? half.split(":") : []);
  const head = groups(halves[0]);
  const tail = groups(halves[1] ?? "");
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  let value = 0n;
  for (const group of [...head, ...Array(missing).fill("0"), ...tail]) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    value = (value << 16n) | BigInt("0x" + group);
  }
  return value;
}

/** "10.0.0.1", "10.0.0.0/8", "2001:db8::/32"; null when it is none. */
export function parseAddress(text: string): AddressRange | null {
  const [address, prefix, ...more] = text.trim().split("/");
  if (more.length) return null;
  const family = address.includes(":") ? 6 : 4;
  const value = family === 6 ? ipv6(address) : ipv4(address);
  const size = family === 6 ? 128 : 32;
  if (value === null) return null;
  if (prefix !== undefined && !/^\d{1,3}$/.test(prefix)) return null;
  const length = prefix === undefined ? size : Number(prefix);
  if (length > size) return null;
  const host = (1n << BigInt(size - length)) - 1n;
  return { family, from: value & ~host, to: value | host };
}

export const isAny = (text: string) => /^\s*(any)?\s*$/i.test(text);

/** Null for "any address"; an empty list matches nothing. */
export function resolveAddress(
  text: string,
  sets: readonly AddressSet[] = [],
): AddressRange[] | null {
  if (isAny(text)) return null;
  const value = text.trim();
  const list = value.startsWith("@")
    ? (sets.find((set) => set.name === value.slice(1))?.addresses ?? [])
    : [value];
  return list.flatMap((item) => parseAddress(item) ?? []);
}

/** Runs of ports; none means any port. Null when it cannot be read. */
export function parsePorts(text: string): [number, number][] | null {
  if (isAny(text)) return [];
  const result: [number, number][] = [];
  for (const part of text.split(",")) {
    const match = /^\s*(\d{1,5})(?:\s*-\s*(\d{1,5}))?\s*$/.exec(part);
    if (!match) return null;
    const from = Number(match[1]);
    const to = Number(match[2] ?? match[1]);
    if (from < 1 || to > 65535 || from > to) return null;
    result.push([from, to]);
  }
  return result;
}

const within = (inner: AddressRange, outer: AddressRange) =>
  inner.family === outer.family &&
  inner.from >= outer.from &&
  inner.to <= outer.to;

const contains = (ranges: AddressRange[] | null, address: string) => {
  if (!ranges) return true;
  const one = parseAddress(address);
  return one !== null && ranges.some((range) => within(one, range));
};

export function ruleMatches(
  rule: FirewallRule,
  packet: Packet,
  sets: readonly AddressSet[] = [],
) {
  if (rule.direction !== packet.direction) return false;
  if (rule.protocol !== "any" && rule.protocol !== packet.protocol)
    return false;
  const ports = parsePorts(rule.ports);
  if (!ports) return false;
  if (
    ports.length &&
    (packet.protocol === "icmp" ||
      !ports.some(([from, to]) => packet.port >= from && packet.port <= to))
  )
    return false;
  return (
    contains(resolveAddress(rule.source, sets), packet.source) &&
    contains(resolveAddress(rule.destination, sets), packet.destination)
  );
}

export const banIsLive = (ban: FirewallBan, now: number) =>
  ban.expiresAt === null || ban.expiresAt > now;

export type Verdict = {
  action: FirewallAction;
  /** What decided. */
  by: "off" | "ban" | "rule" | "default";
  rule?: FirewallRule;
  ban?: FirewallBan;
};

/** What would happen to a connection. Answers of established ones pass. */
export function judge(
  packet: Packet,
  {
    rules,
    defaults,
    sets = [],
    bans = [],
    now = Date.now(),
  }: {
    rules: readonly FirewallRule[];
    defaults: FirewallDefaults;
    sets?: readonly AddressSet[];
    bans?: readonly FirewallBan[];
    now?: number;
  },
): Verdict {
  if (!defaults.enabled) return { action: "allow", by: "off" };
  if (packet.direction === "in") {
    const ban = bans.find(
      (item) =>
        banIsLive(item, now) &&
        contains(resolveAddress(item.address) ?? [], packet.source),
    );
    if (ban) return { action: "deny", by: "ban", ban };
  }
  const rule = rules.find(
    (item) => item.enabled && ruleMatches(item, packet, sets),
  );
  if (rule) return { action: rule.action, by: "rule", rule };
  return {
    action: defaults[packet.direction === "in" ? "incoming" : "outgoing"],
    by: "default",
  };
}

/**
 * Rules that can never match, each with the earlier one that takes all their
 * connections, by id.
 */
export function shadowedRules(
  rules: readonly FirewallRule[],
  sets: readonly AddressSet[] = [],
) {
  const covers = (outer: string, inner: string) => {
    const big = resolveAddress(outer, sets);
    if (!big) return true;
    const small = resolveAddress(inner, sets);
    return (
      !!small?.length &&
      small.every((range) => big.some((other) => within(range, other)))
    );
  };
  const coversPorts = (outer: string, inner: string) => {
    const big = parsePorts(outer);
    const small = parsePorts(inner);
    if (!big || !small) return false;
    if (!big.length) return true;
    return (
      small.length > 0 &&
      small.every(([from, to]) => big.some(([a, b]) => from >= a && to <= b))
    );
  };
  const result = new Map<string, FirewallRule>();
  rules.forEach((rule, i) => {
    if (!rule.enabled) return;
    const over = rules
      .slice(0, i)
      .find(
        (other) =>
          other.enabled &&
          other.direction === rule.direction &&
          (other.protocol === "any" || other.protocol === rule.protocol) &&
          coversPorts(other.ports, rule.ports) &&
          covers(other.source, rule.source) &&
          covers(other.destination, rule.destination),
      );
    if (over) result.set(rule.id, over);
  });
  return result;
}

export type RuleProblems = {
  source?: "address" | "set";
  destination?: "address" | "set";
  ports?: "format" | "protocol";
};

export function ruleProblems(
  rule: FirewallRule,
  sets: readonly AddressSet[] = [],
): RuleProblems {
  const problems: RuleProblems = {};
  for (const side of ["source", "destination"] as const) {
    const value = rule[side].trim();
    if (isAny(value)) continue;
    if (value.startsWith("@")) {
      if (!sets.some((set) => set.name === value.slice(1)))
        problems[side] = "set";
    } else if (!parseAddress(value)) problems[side] = "address";
  }
  const ports = parsePorts(rule.ports);
  if (!ports) problems.ports = "format";
  else if (ports.length && rule.protocol === "icmp")
    problems.ports = "protocol";
  return problems;
}
