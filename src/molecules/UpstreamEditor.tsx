import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { Checkbox } from "../atoms/Checkbox";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { NumberInput } from "../atoms/NumberInput";
import { Select } from "../atoms/Select";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { HealthStatus } from "./HealthStatus";
import {
  trafficShare,
  type Backend,
  type Balancing,
  type Upstream,
} from "./reverse-proxy";

const balancings: Balancing[] = [
  "round-robin",
  "least-connections",
  "ip-hash",
];

/** The servers behind a name, and how requests are split between them. */
export function UpstreamEditor({
  value,
  onChange,
}: {
  value: Upstream;
  onChange: (value: Upstream) => void;
}) {
  const id = useId();
  const { system, number } = useLocale();
  const text = system.reverseProxy;
  const share = trafficShare(
    value.backends.map((b) => ({ ...b, weight: b.weight || 0 })),
  );
  const change = (backend: string, patch: Partial<Backend>) =>
    onChange({
      ...value,
      backends: value.backends.map((b) =>
        b.id === backend ? { ...b, ...patch } : b,
      ),
    });
  const add = () =>
    onChange({
      ...value,
      backends: [
        ...value.backends,
        {
          id: crypto.randomUUID(),
          address: "",
          weight: 1,
          enabled: true,
        },
      ],
    });
  const nothing =
    value.backends.length > 0 &&
    Object.values(share).every((part) => part === 0);

  return (
    <section
      aria-labelledby={id}
      className="@container card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <h2 id={id} className="truncate text-[13px] font-semibold">
        {text.upstreamTitle(value.name)}
      </h2>
      <div className="grid gap-3 @md:grid-cols-2">
        <label className="grid gap-1.5">
          {text.balancing}
          <Select
            value={value.balancing}
            onChange={(event) =>
              onChange({
                ...value,
                balancing: event.target.value as Balancing,
              })
            }
          >
            {balancings.map((item) => (
              <option key={item} value={item}>
                {text.balancings[item]}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1.5">
          {text.healthPath}
          <Input
            value={value.healthPath}
            placeholder="/health"
            spellCheck={false}
            onChange={(event) =>
              onChange({ ...value, healthPath: event.target.value })
            }
          />
        </label>
      </div>
      {nothing && (
        <p role="alert" className="rounded-xl bg-danger/12 px-3 py-2">
          {text.nobody}
        </p>
      )}
      <ul className="divide-y divide-line">
        {value.backends.map((backend, i) => {
          const name = backend.address || text.backend(number(i + 1));
          return (
            <li
              key={backend.id}
              className="flex flex-wrap items-center gap-2 py-2"
            >
              <HealthStatus
                compact
                state={backend.state ?? "unknown"}
                name={name}
              />
              <Input
                aria-label={text.address(number(i + 1))}
                value={backend.address}
                placeholder="10.0.0.5:3000"
                spellCheck={false}
                className="min-w-0 flex-1 basis-36 font-mono"
                onChange={(event) =>
                  change(backend.id, { address: event.target.value })
                }
              />
              <label className="flex items-center gap-1.5 text-muted">
                {text.weight}
                <NumberInput
                  min={0}
                  max={100}
                  value={backend.weight}
                  className="w-16!"
                  onChange={(weight) => change(backend.id, { weight })}
                />
              </label>
              <span
                className="w-12 text-right text-muted tabular-nums"
                title={text.share}
              >
                {number(share[backend.id], {
                  style: "percent",
                  maximumFractionDigits: 0,
                })}
              </span>
              <label className="flex items-center gap-1 text-muted">
                <Checkbox
                  label={text.backupOf(name)}
                  checked={backend.backup ?? false}
                  onChange={(backup) => change(backend.id, { backup })}
                />
                {text.backup}
              </label>
              <Switch
                label={text.enable(name)}
                checked={backend.enabled}
                onChange={(enabled) => change(backend.id, { enabled })}
              />
              <IconButton
                className="ml-auto inline-grid size-6 shrink-0 place-items-center rounded text-muted hover:bg-line hover:text-ink"
                label={text.removeBackend(name)}
                onClick={() =>
                  onChange({
                    ...value,
                    backends: value.backends.filter((b) => b.id !== backend.id),
                  })
                }
              >
                <Trash2 size={14} />
              </IconButton>
            </li>
          );
        })}
      </ul>
      <Button tone="secondary" onClick={add}>
        <Plus size={13} />
        {text.addBackend}
      </Button>
    </section>
  );
}
