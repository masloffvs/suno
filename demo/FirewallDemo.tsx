import { useState } from "react";
import {
  AddressSets,
  ApplyChanges,
  BanList,
  FirewallPolicy,
  FirewallRules,
  PacketTest,
  type AddressSet,
  type FirewallBan,
  type FirewallDefaults,
  type FirewallRule,
} from "../src";

const wait = () => new Promise((done) => setTimeout(done, 600));

const rule = (
  id: string,
  comment: string,
  more: Partial<FirewallRule>,
): FirewallRule => ({
  id,
  comment,
  action: "allow",
  direction: "in",
  protocol: "tcp",
  source: "",
  destination: "",
  ports: "",
  enabled: true,
  ...more,
});

const initial = {
  defaults: {
    enabled: true,
    incoming: "deny",
    outgoing: "allow",
    logBlocked: true,
  } as FirewallDefaults,
  rules: [
    rule("1", "SSH из офиса", {
      source: "@office",
      ports: "22",
      hits: 418,
    }),
    rule("2", "Сайт", { ports: "80,443", hits: 1_284_000 }),
    rule("3", "База только из внутренней сети", {
      source: "10.0.0.0/8",
      ports: "5432",
      hits: 9120,
    }),
    rule("4", "Telnet закрыт", {
      action: "reject",
      ports: "23",
      hits: 77,
    }),
    rule("5", "Старое правило для HTTPS", {
      action: "deny",
      source: "198.51.100.0/24",
      ports: "443",
      hits: 0,
    }),
    rule("6", "Ping", { protocol: "icmp", enabled: false }),
    rule("7", "Почту наружу не слать", {
      direction: "out",
      action: "deny",
      ports: "25",
      hits: 3,
    }),
  ],
  sets: [
    {
      id: "office",
      name: "office",
      addresses: ["203.0.113.0/28", "2001:db8:10::/48"],
    },
  ] as AddressSet[],
};

export function FirewallDemo() {
  const [applied, setApplied] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [bans, setBans] = useState<FirewallBan[]>(() => [
    {
      id: "a",
      address: "198.51.100.23",
      reason: "Подбор пароля по SSH",
      bannedAt: Date.now() - 12 * 60_000,
      expiresAt: Date.now() + 48 * 60_000,
    },
    {
      id: "b",
      address: "192.0.2.0/24",
      reason: "Сканирование портов",
      bannedAt: Date.now() - 3 * 86_400_000,
      expiresAt: null,
    },
  ]);

  // Counts the parts that differ, rule by rule.
  const differs = (a: unknown, b: unknown) =>
    JSON.stringify(a) !== JSON.stringify(b);
  const ids = new Set([...applied.rules, ...draft.rules].map((r) => r.id));
  const changes =
    [...ids].filter((id) =>
      differs(
        applied.rules.find((r) => r.id === id),
        draft.rules.find((r) => r.id === id),
      ),
    ).length +
    Number(differs(applied.defaults, draft.defaults)) +
    Number(differs(applied.sets, draft.sets)) +
    // The same rules in another order are a change too.
    Number(
      differs(
        applied.rules.map((r) => r.id).filter((id) => draft.rules.some((r) => r.id === id)),
        draft.rules.map((r) => r.id).filter((id) => applied.rules.some((r) => r.id === id)),
      ),
    );

  return (
    <div className="space-y-3">
      <ApplyChanges
        changes={changes}
        seconds={20}
        onApply={wait}
        onConfirm={() => setApplied(draft)}
        onRevert={() => {}}
        onDiscard={() => setDraft(applied)}
      />
      <FirewallPolicy
        value={draft.defaults}
        onChange={(defaults) => setDraft((old) => ({ ...old, defaults }))}
        you={{ address: "203.0.113.5", port: 22 }}
        rules={draft.rules}
        sets={draft.sets}
        bans={bans}
      />
      <FirewallRules
        rules={draft.rules}
        sets={draft.sets}
        onChange={(rules) => setDraft((old) => ({ ...old, rules }))}
      />
      <div className="grid items-start gap-3 @4xl:grid-cols-2">
        <PacketTest
          rules={draft.rules}
          defaults={draft.defaults}
          sets={draft.sets}
          bans={bans}
          initial={{
            direction: "in",
            protocol: "tcp",
            source: "198.51.100.8",
            destination: "",
            port: 443,
          }}
        />
        <AddressSets
          value={draft.sets}
          rules={draft.rules}
          onChange={(sets) => setDraft((old) => ({ ...old, sets }))}
        />
      </div>
      <BanList
        bans={bans}
        onBan={async (address, minutes, reason) => {
          await wait();
          setBans((list) => [
            {
              id: crypto.randomUUID(),
              address,
              reason,
              bannedAt: Date.now(),
              expiresAt: minutes && Date.now() + minutes * 60_000,
            },
            ...list,
          ]);
        }}
        onUnban={async (id) => {
          await wait();
          setBans((list) => list.filter((ban) => ban.id !== id));
        }}
      />
    </div>
  );
}
