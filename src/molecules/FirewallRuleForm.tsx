import { useId, useState } from "react";
import { Button } from "../atoms/Button";
import { DialogActions } from "../atoms/DialogActions";
import { Input } from "../atoms/Input";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";
import { Field } from "./Field";
import {
  ruleProblems,
  type AddressSet,
  type FirewallAction,
  type FirewallDirection,
  type FirewallProtocol,
  type FirewallRule,
} from "./firewall";

const actions: FirewallAction[] = ["allow", "deny", "reject"];
const directions: FirewallDirection[] = ["in", "out"];
const protocols: FirewallProtocol[] = ["tcp", "udp", "any", "icmp"];

export const newFirewallRule: FirewallRule = {
  id: "",
  action: "allow",
  direction: "in",
  protocol: "tcp",
  source: "",
  destination: "",
  ports: "",
  enabled: true,
};

/** The fields of one rule. Put it in a Modal or on a page. */
export function FirewallRuleForm({
  rule = newFirewallRule,
  sets = [],
  onSave,
  onCancel,
}: {
  rule?: FirewallRule;
  /** Offered for the addresses as `@name`. */
  sets?: readonly AddressSet[];
  /** A new rule has an empty id. */
  onSave: (rule: FirewallRule) => void;
  onCancel?: () => void;
}) {
  const { system } = useLocale();
  const text = system.firewall;
  const list = useId();
  const [value, setValue] = useState(rule);
  const [tried, setTried] = useState(false);
  const problems = ruleProblems(value, sets);
  const set = (patch: Partial<FirewallRule>) =>
    setValue({ ...value, ...patch });

  const choice = <K extends "action" | "direction" | "protocol">(
    key: K,
    items: readonly FirewallRule[K][],
    words: Record<FirewallRule[K] & string, string>,
    label: string,
  ) => (
    <Field label={label}>
      {(control) => (
        <Select
          {...control}
          value={value[key]}
          onChange={(event) =>
            set({ [key]: event.target.value as FirewallRule[K] })
          }
        >
          {items.map((item) => (
            <option key={item} value={item}>
              {words[item as FirewallRule[K] & string]}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
  const address = (side: "source" | "destination") => (
    <Field
      label={text[side]}
      hint={side === "source" ? text.addressHint : undefined}
      error={
        tried && problems[side] ? text.addressProblems[problems[side]] : ""
      }
    >
      {(control) => (
        <Input
          {...control}
          list={list}
          value={value[side]}
          placeholder={text.anywhere}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => set({ [side]: event.target.value })}
        />
      )}
    </Field>
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (Object.keys(problems).length) return;
        onSave({
          ...value,
          source: value.source.trim(),
          destination: value.destination.trim(),
          ports: value.ports.trim(),
        });
      }}
    >
      <div className="space-y-3 px-3">
        <div className="grid grid-cols-3 gap-2">
          {choice("action", actions, text.actions, text.action)}
          {choice("direction", directions, text.directions, text.direction)}
          {choice("protocol", protocols, text.protocols, text.protocol)}
        </div>
        {address("source")}
        {address("destination")}
        <datalist id={list}>
          {sets.map((item) => (
            <option key={item.id} value={"@" + item.name} />
          ))}
        </datalist>
        <Field
          label={text.ports}
          hint={text.portsHint}
          error={
            tried && problems.ports ? text.portProblems[problems.ports] : ""
          }
        >
          {(control) => (
            <Input
              {...control}
              value={value.ports}
              placeholder={text.anyPort}
              autoComplete="off"
              onChange={(event) => set({ ports: event.target.value })}
            />
          )}
        </Field>
        <Field label={text.comment}>
          {(control) => (
            <Input
              {...control}
              value={value.comment ?? ""}
              onChange={(event) => set({ comment: event.target.value })}
            />
          )}
        </Field>
      </div>
      <DialogActions>
        {onCancel && (
          <Button tone="secondary" onClick={onCancel}>
            {system.settings.cancel}
          </Button>
        )}
        <Button type="submit">{text.save}</Button>
      </DialogActions>
    </form>
  );
}
