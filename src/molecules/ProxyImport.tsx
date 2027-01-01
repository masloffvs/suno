import { useId, useMemo, useState } from "react";
import { Button } from "../atoms/Button";
import { Select } from "../atoms/Select";
import { reasonOf } from "../hooks/use-access-rows";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import { DataTable, type Column } from "./DataTable";
import {
  parseProxyList,
  proxyProtocols,
  type ProxyEndpoint,
  type ProxyLine,
  type ProxyProtocol,
} from "./proxy";

/**
 * Proxies pasted in bulk: what was read, what was not and what is already
 * there, before anything is added.
 */
export function ProxyImport({
  existing = [],
  onImport,
}: {
  /** The proxies there already are, to tell repeats apart. */
  existing?: readonly ProxyEndpoint[];
  /** A rejection's message is shown and the text stays. */
  onImport: (proxies: ProxyEndpoint[]) => unknown;
}) {
  const { system, number } = useLocale();
  const text = system.proxy;
  const id = useId();
  const [value, setValue] = useState("");
  const [protocol, setProtocol] = useState<ProxyProtocol>("http");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [added, setAdded] = useState(0);

  const lines = useMemo(
    () => parseProxyList(value, protocol, existing),
    [value, protocol, existing],
  );
  const good = lines.filter((line) => !line.problem);
  const broken = lines.filter((line) => line.problem === "format");
  const repeats = lines.filter((line) => line.problem === "duplicate").length;

  async function add() {
    if (busy || !good.length) return;
    const proxies = good.map((line) => line.proxy!);
    setBusy(true);
    setFailed("");
    try {
      await onImport(proxies);
      setValue("");
      setAdded(proxies.length);
    } catch (reason) {
      setFailed(reasonOf(reason) || text.importFailed);
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<ProxyLine>[] = [
    {
      id: "protocol",
      title: text.protocol,
      width: 90,
      cell: (line) => line.proxy!.protocol.toUpperCase(),
    },
    {
      id: "address",
      title: text.address,
      cell: (line) => (
        <span className="block truncate font-mono">
          {line.proxy!.host}:{line.proxy!.port}
        </span>
      ),
    },
    {
      id: "user",
      title: text.user,
      cell: (line) => (
        <span className="block truncate text-muted">
          {line.proxy!.username || "—"}
        </span>
      ),
    },
  ];

  return (
    <section
      aria-labelledby={id + "title"}
      className="@container card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id + "title"} className="text-[13px] font-semibold">
          {text.importTitle}
        </h2>
        <label className="flex items-center gap-2 text-muted">
          {text.noScheme}
          <Select
            value={protocol}
            onChange={(event) =>
              setProtocol(event.target.value as ProxyProtocol)
            }
          >
            {proxyProtocols.map((item) => (
              <option key={item} value={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </Select>
        </label>
      </header>
      <textarea
        aria-label={text.paste}
        aria-describedby={id + "help"}
        value={value}
        readOnly={busy}
        spellCheck={false}
        autoComplete="off"
        rows={6}
        placeholder={
          "203.0.113.10:8080\n203.0.113.11:1080:user:password\nsocks5://user:password@proxy.example:1080"
        }
        className="suno-input block w-full resize-y rounded-[10px] bg-paper p-2 font-mono text-xs"
        onChange={(event) => {
          setValue(event.target.value);
          setAdded(0);
          setFailed("");
        }}
      />
      <p id={id + "help"} className="text-muted">
        {text.pasteHelp}
      </p>
      {lines.length > 0 && (
        <p role="status" className="flex flex-wrap gap-x-3 gap-y-1">
          <span className="text-success">{text.readable(good.length)}</span>
          {repeats > 0 && (
            <span className="text-warning">{text.repeats(repeats)}</span>
          )}
          {broken.length > 0 && (
            <span className="text-danger">{text.unread(broken.length)}</span>
          )}
        </p>
      )}
      {broken.length > 0 && (
        <ul className="max-h-24 overflow-y-auto rounded-xl bg-danger/12 px-3 py-2">
          {broken.slice(0, 50).map((line) => (
            <li key={line.line} className="truncate">
              <span className="text-muted">{text.line(number(line.line))}</span>{" "}
              <span className="font-mono">{line.text}</span>
            </li>
          ))}
        </ul>
      )}
      {good.length > 0 && (
        <DataTable
          label={text.preview}
          items={good}
          itemKey={(line) => line.line}
          columns={columns}
          maxHeight="240px"
        />
      )}
      {failed && <Alert tone="danger">{failed}</Alert>}
      <footer className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-success">
          {added > 0 && text.added(added)}
        </p>
        <Button
          className="ml-auto"
          disabled={!good.length}
          aria-disabled={busy || undefined}
          onClick={add}
        >
          {busy ? text.adding : text.add(good.length)}
        </Button>
      </footer>
    </section>
  );
}
