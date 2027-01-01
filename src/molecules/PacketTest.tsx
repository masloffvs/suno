import { useId, useState } from "react";
import { Input } from "../atoms/Input";
import { NumberInput } from "../atoms/NumberInput";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";
import {
  judge,
  parseAddress,
  type AddressSet,
  type FirewallBan,
  type FirewallDefaults,
  type FirewallRule,
  type Packet,
} from "./firewall";
import { firewallLooks } from "./FirewallRules";

const start: Packet = {
  direction: "in",
  protocol: "tcp",
  source: "",
  destination: "",
  port: 443,
};

/**
 * "Would this connection get through?", answered from the rules as they are on
 * screen, before they are applied.
 */
export function PacketTest({
  rules,
  defaults,
  sets = [],
  bans = [],
  initial = start,
}: {
  rules: readonly FirewallRule[];
  defaults: FirewallDefaults;
  sets?: readonly AddressSet[];
  bans?: readonly FirewallBan[];
  initial?: Packet;
}) {
  const id = useId();
  const { system, number } = useLocale();
  const text = system.firewall;
  const [packet, setPacket] = useState(initial);
  const set = (patch: Partial<Packet>) => setPacket({ ...packet, ...patch });
  // The address that matters: where it comes from, or where it goes.
  const other = packet.direction === "in" ? "source" : "destination";
  const address = packet[other].trim();
  const valid = !address.includes("/") && parseAddress(address) !== null;
  const verdict =
    valid && (packet.protocol === "icmp" || packet.port >= 1)
      ? judge(packet, { rules, defaults, sets, bans })
      : undefined;
  const look = verdict && firewallLooks[verdict.action];
  const position = verdict?.rule
    ? rules
        .filter((rule) => rule.direction === packet.direction)
        .indexOf(verdict.rule) + 1
    : 0;

  return (
    <section
      aria-labelledby={id}
      className="@container card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <h2 id={id} className="text-[13px] font-semibold">
        {text.test}
      </h2>
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-4">
        <label className="grid gap-1.5">
          {text.direction}
          <Select
            value={packet.direction}
            onChange={(event) =>
              set({ direction: event.target.value as Packet["direction"] })
            }
          >
            <option value="in">{text.directions.in}</option>
            <option value="out">{text.directions.out}</option>
          </Select>
        </label>
        <label className="grid gap-1.5">
          {text.protocol}
          <Select
            value={packet.protocol}
            onChange={(event) =>
              set({ protocol: event.target.value as Packet["protocol"] })
            }
          >
            {(["tcp", "udp", "icmp"] as const).map((item) => (
              <option key={item} value={item}>
                {text.protocols[item]}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1.5">
          {packet.direction === "in" ? text.source : text.destination}
          <Input
            value={packet[other]}
            placeholder="203.0.113.7"
            spellCheck={false}
            className="font-mono"
            onChange={(event) => set({ [other]: event.target.value })}
          />
        </label>
        <label className="grid gap-1.5">
          {text.port}
          <NumberInput
            min={1}
            max={65535}
            value={packet.port}
            disabled={packet.protocol === "icmp"}
            onChange={(port) => set({ port })}
          />
        </label>
      </div>
      <div
        role="status"
        className={`rounded-xl px-3 py-2.5 ${look ? look.tint : "bg-paper text-muted"}`}
      >
        {!verdict || !look ? (
          text.testHelp
        ) : (
          <>
            <p className="flex items-center gap-1.5 font-semibold">
              <look.Icon size={14} aria-hidden="true" />
              {text.verdicts[verdict.action]}
            </p>
            <p className="text-ink">
              {verdict.by === "rule"
                ? text.byRule(number(position), verdict.rule!.comment ?? "")
                : verdict.by === "ban"
                  ? text.byBan(verdict.ban!.address)
                  : verdict.by === "off"
                    ? text.byOff
                    : text.byDefault}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
