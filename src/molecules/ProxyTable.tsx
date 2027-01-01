import { useRef, useState } from "react";
import { Copy, RotateCw, Trash2 } from "lucide-react";
import { Button } from "../atoms/Button";
import { Checkbox } from "../atoms/Checkbox";
import { Segments } from "../atoms/Segments";
import { reasonOf, useWide } from "../hooks/use-access-rows";
import { useRowSelection, useSelection } from "../hooks/use-selection";
import { useSort, type Sortable } from "../hooks/use-sort";
import { useLocale } from "../i18n";
import { ActionMenu, type MenuAction } from "./ActionMenu";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import { formatLatency } from "./health-look";
import { HealthStatus } from "./HealthStatus";
import { ListPanel } from "./ListPanel";
import {
  formatProxy,
  type ProxyFormat,
  type ProxyServer,
} from "./proxy";
import { SelectionBar } from "./SelectionBar";
import { SortHeader } from "./SortHeader";
import { VirtualTable } from "./VirtualTable";

const formats: ProxyFormat[] = ["url", "hostFirst", "userFirst", "curl"];
const filters = ["all", "up", "down", "unknown"] as const;

const sortables: Sortable<ProxyServer>[] = [
  { id: "address", sortBy: (p) => `${p.host}:${p.port}` },
  { id: "country", sortBy: (p) => p.country },
  { id: "latency", sortBy: (p) => p.latencyMs },
  { id: "state", sortBy: (p) => p.state },
  { id: "checked", sortBy: (p) => p.checkedAt },
];

/**
 * A list of proxies: search, state, copying in several formats, and checking
 * or removing many at once. Passwords are never drawn.
 */
export function ProxyTable({
  proxies,
  onCheck,
  onRemove,
  checking,
}: {
  proxies: readonly ProxyServer[];
  onCheck?: (ids: string[]) => void;
  /** A rejection's message is shown. */
  onRemove?: (ids: string[]) => unknown;
  /** Proxies being checked now. */
  checking?: ReadonlySet<string>;
}) {
  const { system, number, date, code } = useLocale();
  const text = system.proxy;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [removing, setRemoving] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState("");
  const [copied, setCopied] = useState("");
  const selection = useSelection<string>();
  const region = useRef<HTMLDivElement>(null);
  const wide = useWide(region, 720);
  const regions = new Intl.DisplayNames([code], { type: "region" });
  const country = (value?: string) => {
    if (!value) return "—";
    try {
      return regions.of(value.toUpperCase()) ?? value;
    } catch {
      return value;
    }
  };

  const needle = search.trim().toLowerCase();
  const found = proxies.filter(
    (p) =>
      (filter === "all" || p.state === filter) &&
      (!needle ||
        [p.host, p.port, p.username, p.country, country(p.country), p.protocol]
          .join(" ")
          .toLowerCase()
          .includes(needle)),
  );
  const { sorted, sort, toggle } = useSort(found, sortables);
  const order = sorted.map((p) => p.id);
  const gestures = useRowSelection(selection, order);
  // Only what is on screen is acted on: a filter must not hide a removal.
  const chosen = sorted.filter((p) => selection.selected.has(p.id));
  const ids = chosen.map((p) => p.id);

  async function copy(list: ProxyServer[], format: ProxyFormat) {
    setFailed("");
    try {
      await navigator.clipboard.writeText(
        list.map((p) => formatProxy(p, format)).join("\n"),
      );
      setCopied(text.copied(list.length));
    } catch {
      setFailed(text.copyFailed);
    }
  }
  function askToRemove(list: string[]) {
    setRemoving(list);
    setAsking(true);
  }
  async function remove() {
    setFailed("");
    try {
      await onRemove!(removing);
      selection.clear();
    } catch (reason) {
      setFailed(reasonOf(reason) || text.removeFailed);
    }
  }

  const actions = (proxy: ProxyServer): MenuAction[] => [
    ...formats.map((format) => ({
      label: text.copyAs(text.formats[format]),
      icon: <Copy size={14} />,
      onSelect: () => copy([proxy], format),
    })),
    ...(onCheck
      ? [
          {
            label: text.check,
            icon: <RotateCw size={14} />,
            disabled: checking?.has(proxy.id),
            onSelect: () => onCheck([proxy.id]),
          },
        ]
      : []),
    ...(onRemove
      ? [
          {
            label: text.remove,
            icon: <Trash2 size={14} />,
            tone: "danger" as const,
            onSelect: () => askToRemove([proxy.id]),
          },
        ]
      : []),
  ];

  const heading = (
    id: string,
    label: string,
    width?: number,
    extra = "",
  ) => (
    <SortHeader
      key={id}
      label={label}
      width={width}
      className={extra}
      direction={sort?.id === id ? sort.direction : undefined}
      onSort={() => toggle(id)}
    />
  );

  return (
    <>
      <ListPanel
        title={text.title}
        count={proxies.length}
        search={{ value: search, onChange: setSearch, label: text.search }}
        fluid
      >
        <div ref={region} className="min-w-0" {...gestures.container}>
          <div className="px-3 pb-2">
            <div className="max-w-md">
              <Segments
                label={text.show}
                values={filters.map((item) => text.filters[item])}
                value={text.filters[filter]}
                onChange={(next) =>
                  setFilter(
                    filters.find((item) => text.filters[item] === next)!,
                  )
                }
              />
            </div>
          </div>
          {failed && (
            <div className="px-3 pb-2">
              <Alert tone="danger" onClose={() => setFailed("")}>
                {failed}
              </Alert>
            </div>
          )}
          <p role="status" className="sr-only">
            {copied}
          </p>
          <SelectionBar count={chosen.length} onClear={selection.clear}>
            {onCheck && (
              <Button tone="secondary" onClick={() => onCheck(ids)}>
                <RotateCw size={13} />
                {text.check}
              </Button>
            )}
            <Button tone="secondary" onClick={() => copy(chosen, "url")}>
              <Copy size={13} />
              {text.copy}
            </Button>
            {onRemove && (
              <Button tone="secondary" onClick={() => askToRemove(ids)}>
                <Trash2 size={13} />
                {text.remove}
              </Button>
            )}
          </SelectionBar>
          <VirtualTable
            label={text.title}
            items={sorted}
            itemKey={(p) => p.id}
            columns={wide ? 7 : 5}
            empty={proxies.length ? undefined : text.empty}
            rowBusy={(p) => checking?.has(p.id) ?? false}
            rowProps={(p) => ({
              ...gestures.row(p.id),
              "aria-selected": selection.selected.has(p.id),
            })}
            header={
              <tr className="bg-paper text-muted">
                <th scope="col" className="py-1" style={{ width: 44 }}>
                  <Checkbox
                    label={text.selectAll}
                    checked={chosen.length > 0 && chosen.length === sorted.length}
                    mixed={chosen.length > 0 && chosen.length < sorted.length}
                    disabled={!sorted.length}
                    onChange={(on) => selection.set(order, on)}
                  />
                </th>
                {heading("address", text.address)}
                {wide && heading("country", text.country, 130)}
                {heading("latency", text.latency, wide ? 100 : 96, "text-right")}
                {wide ? (
                  heading("state", text.state, 130)
                ) : (
                  <th scope="col" style={{ width: 40 }}>
                    <span className="sr-only">{text.state}</span>
                  </th>
                )}
                {wide && heading("checked", text.checked, 120)}
                <th scope="col" style={{ width: 56 }} />
              </tr>
            }
            row={(p) => (
              <>
                <td {...gestures.cell(p.id)}>
                  <Checkbox
                    label={text.select(`${p.host}:${p.port}`)}
                    checked={selection.selected.has(p.id)}
                    onChange={(on, shift) =>
                      selection.toggle(p.id, on, shift, order)
                    }
                  />
                </td>
                <td>
                  <span className="block truncate font-mono">
                    {p.host}:{p.port}
                  </span>
                  <span className="block truncate text-[11px] text-muted">
                    {!wide && p.country && `${p.country} · `}
                    {p.protocol.toUpperCase()}
                    {p.username && ` · ${p.username}`}
                    {p.error && ` · ${p.error}`}
                  </span>
                </td>
                {wide && (
                  <td className="truncate" title={country(p.country)}>
                    {country(p.country)}
                  </td>
                )}
                <td className="text-right">
                  {p.latencyMs === undefined
                    ? "—"
                    : formatLatency(p.latencyMs, number)}
                </td>
                <td>
                  <HealthStatus
                    compact={!wide}
                    state={p.state}
                    label={text.states[p.state]}
                  />
                </td>
                {wide && (
                  <td className="text-muted">
                    {p.checkedAt
                      ? date(p.checkedAt, {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "numeric",
                          month: "short",
                        })
                      : "—"}
                  </td>
                )}
                <td className="text-right">
                  <ActionMenu
                    label={text.actions(`${p.host}:${p.port}`)}
                    actions={actions(p)}
                  />
                </td>
              </>
            )}
          />
        </div>
      </ListPanel>
      <ConfirmDialog
        open={asking}
        title={text.removeTitle}
        confirm={text.remove}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      >
        <p>{text.removeText(removing.length)}</p>
      </ConfirmDialog>
    </>
  );
}
