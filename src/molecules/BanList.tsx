import { useState } from "react";
import { ShieldCheck, Unlock } from "lucide-react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { Select } from "../atoms/Select";
import { reasonOf, useRowTasks, useWide } from "../hooks/use-access-rows";
import { useTickingNow } from "../hooks/use-ticking-now";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import { DataTable, type Column } from "./DataTable";
import { EmptyState } from "./EmptyState";
import { banIsLive, parseAddress, type FirewallBan } from "./firewall";
import { ListPanel } from "./ListPanel";

/** In minutes; 0 is until lifted. */
const lengths = [10, 60, 1440, 10080, 0] as const;

/** Addresses shut out for a while or for good, and a way to add one. */
export function BanList({
  bans,
  onBan,
  onUnban,
}: {
  bans: readonly FirewallBan[];
  /** `minutes` is null for a ban that does not run out. */
  onBan?: (address: string, minutes: number | null, reason: string) => unknown;
  onUnban?: (id: string) => unknown;
}) {
  const { system, date, number } = useLocale();
  const text = system.firewall;
  const now = useTickingNow(30_000);
  const live = bans.filter((ban) => banIsLive(ban, now));
  const tasks = useRowTasks(live.map((ban) => ban.id));
  const wide = useWide(tasks.region, 560);
  const [search, setSearch] = useState("");
  const [address, setAddress] = useState("");
  const [minutes, setMinutes] = useState<number>(60);
  const [reason, setReason] = useState("");
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);
  const found = live.filter((ban) =>
    `${ban.address} ${ban.reason ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  const left = (ban: FirewallBan) => {
    if (ban.expiresAt === null) return text.forever;
    const rest = Math.max(1, Math.ceil((ban.expiresAt - now) / 60_000));
    const [amount, unit] =
      rest < 90
        ? [rest, "minute"]
        : rest < 2880
          ? [Math.round(rest / 60), "hour"]
          : [Math.round(rest / 1440), "day"];
    return number(amount, { style: "unit", unit, unitDisplay: "short" });
  };

  async function ban() {
    const value = address.trim();
    if (busy) return;
    if (!parseAddress(value)) return setWrong(text.addressProblems.address);
    setBusy(true);
    setWrong("");
    try {
      await onBan!(value, minutes || null, reason.trim());
      setAddress("");
      setReason("");
    } catch (error) {
      setWrong(reasonOf(error) || text.banFailed);
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<FirewallBan>[] = [
    {
      id: "address",
      title: text.address,
      sortBy: (ban) => ban.address,
      cell: (ban) => (
        <div className="min-w-0 py-1">
          <span className="block truncate font-mono">{ban.address}</span>
          <span className="block truncate text-[11px] text-muted">
            {ban.reason ||
              text.since(
                date(ban.bannedAt, { hour: "2-digit", minute: "2-digit" }),
              )}
          </span>
        </div>
      ),
    },
    {
      id: "left",
      title: text.timeLeft,
      width: wide ? 130 : 90,
      sortBy: (ban) => ban.expiresAt ?? Number.MAX_SAFE_INTEGER,
      cell: left,
    },
  ];
  if (onUnban)
    columns.push({
      id: "lift",
      title: "",
      width: 52,
      align: "end",
      cell: (ban) => (
        <IconButton
          label={text.unban(ban.address)}
          disabled={tasks.busy.has(ban.id)}
          onClick={() =>
            tasks.run(
              ban.id,
              text.unbanFailed(ban.address),
              () => onUnban(ban.id),
              true,
            )
          }
        >
          <Unlock size={14} />
        </IconButton>
      ),
    });

  return (
    <ListPanel
      title={text.bans}
      count={live.length}
      search={{ value: search, onChange: setSearch, label: text.searchBans }}
      fluid
    >
      <div ref={tasks.region} tabIndex={-1} className="min-w-0 text-xs">
        {onBan && (
          <form
            className="flex flex-wrap gap-2 px-3 pb-2"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              ban();
            }}
          >
            <Input
              aria-label={text.address}
              aria-invalid={!!wrong}
              value={address}
              placeholder="203.0.113.7"
              spellCheck={false}
              className="min-w-0 flex-1 basis-32 font-mono"
              onChange={(event) => {
                setAddress(event.target.value);
                setWrong("");
              }}
            />
            <Select
              aria-label={text.banFor}
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
            >
              {lengths.map((item) => (
                <option key={item} value={item}>
                  {text.lengths[item]}
                </option>
              ))}
            </Select>
            <Input
              aria-label={text.reason}
              value={reason}
              placeholder={text.reason}
              className="min-w-0 flex-1 basis-32"
              onChange={(event) => setReason(event.target.value)}
            />
            <Button type="submit" aria-disabled={busy || undefined}>
              {text.ban}
            </Button>
            {wrong && (
              <p role="alert" className="w-full text-danger">
                {wrong}
              </p>
            )}
          </form>
        )}
        {tasks.failure && (
          <div className="px-3 pb-2">
            <Alert
              tone="danger"
              title={tasks.failure.title}
              onClose={tasks.dismiss}
            >
              {tasks.failure.reason}
            </Alert>
          </div>
        )}
        {live.length ? (
          <DataTable
            label={text.bans}
            items={found}
            itemKey={(ban) => ban.id}
            columns={columns}
            rowBusy={(ban) => tasks.busy.has(ban.id)}
            maxHeight="320px"
          />
        ) : (
          <EmptyState
            size="compact"
            title={text.noBans}
            icon={<ShieldCheck />}
          />
        )}
      </div>
    </ListPanel>
  );
}
