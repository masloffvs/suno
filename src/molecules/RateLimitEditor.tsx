import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { NumberInput } from "../atoms/NumberInput";
import { Select } from "../atoms/Select";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import type { RateKey, RateLimit, RateUnit } from "./reverse-proxy";

const units: RateUnit[] = ["second", "minute", "hour"];
const keys: RateKey[] = ["ip", "header", "route"];

/** How many requests are let through, rule by rule, each said in words. */
export function RateLimitEditor({
  value,
  onChange,
}: {
  value: readonly RateLimit[];
  onChange: (value: RateLimit[]) => void;
}) {
  const id = useId();
  const { system, number } = useLocale();
  const text = system.reverseProxy;
  const change = (rule: string, patch: Partial<RateLimit>) =>
    onChange(
      value.map((item) => (item.id === rule ? { ...item, ...patch } : item)),
    );
  const add = () =>
    onChange([
      ...value,
      {
        id: crypto.randomUUID(),
        path: "/",
        requests: 100,
        per: "minute",
        burst: 20,
        by: "ip",
        enabled: true,
      },
    ]);
  return (
    <section
      aria-labelledby={id}
      className="@container card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <h2 id={id} className="text-[13px] font-semibold">
        {text.limits}
      </h2>
      {!value.length && <p className="text-muted">{text.noLimits}</p>}
      <ul className="space-y-2">
        {value.map((rule, i) => {
          const name = rule.path || text.rule(number(i + 1));
          return (
            <li key={rule.id} className="space-y-2 rounded-xl bg-paper/60 p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label={text.path}
                  value={rule.path}
                  spellCheck={false}
                  className="min-w-0 flex-1 basis-28 font-mono"
                  onChange={(event) =>
                    change(rule.id, { path: event.target.value })
                  }
                />
                <NumberInput
                  aria-label={text.requests}
                  min={1}
                  max={1_000_000}
                  value={rule.requests}
                  className="w-20!"
                  onChange={(requests) => change(rule.id, { requests })}
                />
                <Select
                  aria-label={text.per}
                  value={rule.per}
                  onChange={(event) =>
                    change(rule.id, { per: event.target.value as RateUnit })
                  }
                >
                  {units.map((item) => (
                    <option key={item} value={item}>
                      {text.units[item]}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label={text.by}
                  value={rule.by}
                  onChange={(event) =>
                    change(rule.id, { by: event.target.value as RateKey })
                  }
                >
                  {keys.map((item) => (
                    <option key={item} value={item}>
                      {text.keys[item]}
                    </option>
                  ))}
                </Select>
                {rule.by === "header" && (
                  <Input
                    aria-label={text.header}
                    value={rule.header ?? ""}
                    placeholder="X-Api-Key"
                    spellCheck={false}
                    className="w-32!"
                    onChange={(event) =>
                      change(rule.id, { header: event.target.value })
                    }
                  />
                )}
                <label className="flex items-center gap-1.5 text-muted">
                  {text.burst}
                  <NumberInput
                    max={1_000_000}
                    value={rule.burst}
                    className="w-16!"
                    onChange={(burst) => change(rule.id, { burst })}
                  />
                </label>
                <span className="ml-auto flex items-center gap-2">
                  <Switch
                    label={text.enable(name)}
                    checked={rule.enabled}
                    onChange={(enabled) => change(rule.id, { enabled })}
                  />
                  <IconButton
                    label={text.removeRule(name)}
                    onClick={() =>
                      onChange(value.filter((item) => item.id !== rule.id))
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </span>
              </div>
              <p className="text-muted">
                {rule.enabled
                  ? text.summary(
                      rule.requests || 0,
                      text.units[rule.per],
                      text.keys[rule.by],
                      rule.burst || 0,
                    )
                  : text.off}
              </p>
            </li>
          );
        })}
      </ul>
      <Button tone="secondary" onClick={add}>
        <Plus size={13} />
        {text.addRule}
      </Button>
    </section>
  );
}
