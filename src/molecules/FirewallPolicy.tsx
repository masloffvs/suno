import { Select } from "../atoms/Select";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import {
  judge,
  type AddressSet,
  type FirewallBan,
  type FirewallDefaults,
  type FirewallRule,
} from "./firewall";
import { SettingRow } from "./SettingRow";
import { SettingsGroup } from "./SettingsGroup";

/**
 * Whether the firewall is on and what happens to what no rule speaks of.
 * Given your own address, it says when these settings would shut you out.
 */
export function FirewallPolicy({
  value,
  onChange,
  you,
  rules = [],
  sets,
  bans,
}: {
  value: FirewallDefaults;
  onChange: (value: FirewallDefaults) => void;
  /** Where you come from and what you manage the server through. */
  you?: { address: string; port: number };
  rules?: readonly FirewallRule[];
  sets?: readonly AddressSet[];
  bans?: readonly FirewallBan[];
}) {
  const { system } = useLocale();
  const text = system.firewall;
  const verdict =
    you &&
    judge(
      {
        direction: "in",
        protocol: "tcp",
        source: you.address,
        destination: "",
        port: you.port,
      },
      { rules, defaults: value, sets, bans },
    );
  const way = (side: "incoming" | "outgoing") => (
    <SettingRow label={text[side]}>
      {(control) => (
        <Select
          {...control}
          value={value[side]}
          onChange={(event) =>
            onChange({
              ...value,
              [side]: event.target.value as "allow" | "deny",
            })
          }
        >
          <option value="allow">{text.actions.allow}</option>
          <option value="deny">{text.actions.deny}</option>
        </Select>
      )}
    </SettingRow>
  );
  return (
    <div className="space-y-2">
      {verdict && verdict.action !== "allow" && (
        <Alert tone="danger" title={text.lockoutTitle}>
          {text.lockout(you!.address, you!.port)}
        </Alert>
      )}
      <SettingsGroup title={text.policy}>
        <SettingRow
          label={text.enabled}
          description={value.enabled ? text.enabledHelp : text.disabledHelp}
        >
          <Switch
            label={text.enabled}
            checked={value.enabled}
            onChange={(enabled) => onChange({ ...value, enabled })}
          />
        </SettingRow>
        {way("incoming")}
        {way("outgoing")}
        <SettingRow label={text.logBlocked}>
          <Switch
            label={text.logBlocked}
            checked={value.logBlocked}
            onChange={(logBlocked) => onChange({ ...value, logBlocked })}
          />
        </SettingRow>
      </SettingsGroup>
    </div>
  );
}
