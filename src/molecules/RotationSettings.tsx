import { NumberInput } from "../atoms/NumberInput";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";
import { SettingRow } from "./SettingRow";
import { SettingsGroup } from "./SettingsGroup";

export type RotationStrategy = "round-robin" | "random" | "sticky" | "fastest";
const strategies: RotationStrategy[] = [
  "round-robin",
  "random",
  "sticky",
  "fastest",
];

export type Rotation = {
  strategy: RotationStrategy;
  /** With "round-robin" and "random": the next proxy after this many requests. */
  everyRequests: number;
  /** With "sticky": how long a client keeps its proxy. */
  stickyMinutes: number;
  /** Errors in a row after which a proxy is set aside. */
  maxFails: number;
  /** For how long it is set aside. */
  cooldownMinutes: number;
  /** Other proxies to try before a request fails. */
  retries: number;
};

export const defaultRotation: Rotation = {
  strategy: "round-robin",
  everyRequests: 1,
  stickyMinutes: 10,
  maxFails: 3,
  cooldownMinutes: 15,
  retries: 2,
};

/** How a pool hands its proxies out. */
export function RotationSettings({
  value,
  onChange,
}: {
  value: Rotation;
  onChange: (value: Rotation) => void;
}) {
  const { system } = useLocale();
  const text = system.proxy.rotation;
  const number = (
    key: Exclude<keyof Rotation, "strategy">,
    min: number,
    max: number,
    label: string,
    description?: string,
  ) => (
    <SettingRow label={label} description={description}>
      {(control) => (
        <NumberInput
          {...control}
          className="w-24!"
          min={min}
          max={max}
          value={value[key]}
          onChange={(next) => onChange({ ...value, [key]: next })}
        />
      )}
    </SettingRow>
  );
  return (
    <SettingsGroup title={text.title}>
      <SettingRow
        label={text.strategy}
        description={text.help[value.strategy]}
      >
        {(control) => (
          <Select
            {...control}
            value={value.strategy}
            onChange={(event) =>
              onChange({
                ...value,
                strategy: event.target.value as RotationStrategy,
              })
            }
          >
            {strategies.map((item) => (
              <option key={item} value={item}>
                {text.strategies[item]}
              </option>
            ))}
          </Select>
        )}
      </SettingRow>
      {(value.strategy === "round-robin" || value.strategy === "random") &&
        number("everyRequests", 1, 10_000, text.everyRequests)}
      {value.strategy === "sticky" &&
        number("stickyMinutes", 1, 1440, text.stickyMinutes)}
      {number("maxFails", 1, 100, text.maxFails)}
      {number("cooldownMinutes", 0, 1440, text.cooldown, text.cooldownHelp)}
      {number("retries", 0, 10, text.retries)}
    </SettingsGroup>
  );
}
