import { useId, useState } from "react";
import { Button } from "../atoms/Button";
import { DialogActions } from "../atoms/DialogActions";
import { Input } from "../atoms/Input";
import { Switch } from "../atoms/Switch";
import { reasonOf } from "../hooks/use-access-rows";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import { Field } from "./Field";
import { routeProblems, type ProxyRoute } from "./reverse-proxy";

export const newRoute: ProxyRoute = {
  id: "",
  host: "",
  path: "/",
  upstream: "",
  enabled: true,
  tls: true,
  forceHttps: true,
  websockets: false,
  stripPrefix: false,
};

const options = ["tls", "forceHttps", "websockets", "stripPrefix"] as const;

/** The fields of one route. Put it in a Modal or on a page. */
export function RouteForm({
  route = newRoute,
  routes = [],
  upstreams = [],
  onSave,
  onCancel,
}: {
  route?: ProxyRoute;
  /** The routes there are, so the same host and path is not taken twice. */
  routes?: readonly ProxyRoute[];
  /** Names to suggest for the destination. */
  upstreams?: readonly string[];
  /** A new route has an empty id. A rejection's message is shown. */
  onSave: (route: ProxyRoute) => unknown;
  onCancel?: () => void;
}) {
  const { system } = useLocale();
  const text = system.reverseProxy;
  const list = useId();
  const [value, setValue] = useState(route);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const problems = routeProblems(value, routes);
  const set = (patch: Partial<ProxyRoute>) => {
    setValue({ ...value, ...patch });
    setFailed("");
  };

  async function save() {
    setTried(true);
    if (busy || Object.keys(problems).length) return;
    setBusy(true);
    setFailed("");
    try {
      await onSave({
        ...value,
        host: value.host.trim().toLowerCase(),
        upstream: value.upstream.trim(),
        forceHttps: value.tls && value.forceHttps,
      });
    } catch (reason) {
      setFailed(reasonOf(reason) || text.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="space-y-3 px-3">
        <Field
          label={text.host}
          hint={text.hostHint}
          error={
            tried && problems.host ? text.hostProblems[problems.host] : ""
          }
          required
        >
          {(control) => (
            <Input
              {...control}
              value={value.host}
              placeholder="app.example.com"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => set({ host: event.target.value })}
            />
          )}
        </Field>
        <Field
          label={text.path}
          error={tried && problems.path ? text.pathProblem : ""}
        >
          {(control) => (
            <Input
              {...control}
              value={value.path}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => set({ path: event.target.value })}
            />
          )}
        </Field>
        <Field
          label={text.upstream}
          hint={text.upstreamHint}
          error={tried && problems.upstream ? text.upstreamProblem : ""}
          required
        >
          {(control) => (
            <Input
              {...control}
              list={list}
              value={value.upstream}
              placeholder="10.0.0.5:3000"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => set({ upstream: event.target.value })}
            />
          )}
        </Field>
        <datalist id={list}>
          {upstreams.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <ul className="space-y-2 text-xs">
          {options
            // Nothing to force without a certificate.
            .filter((key) => key !== "forceHttps" || value.tls)
            .map((key) => (
              <li key={key} className="flex items-center justify-between gap-3">
                <span>{text.options[key]}</span>
                <Switch
                  label={text.options[key]}
                  checked={value[key]}
                  onChange={(on) => set({ [key]: on })}
                />
              </li>
            ))}
        </ul>
        {failed && <Alert tone="danger">{failed}</Alert>}
      </div>
      <DialogActions>
        {onCancel && (
          <Button tone="secondary" disabled={busy} onClick={onCancel}>
            {system.settings.cancel}
          </Button>
        )}
        <Button type="submit" aria-disabled={busy || undefined}>
          {busy ? text.saving : text.save}
        </Button>
      </DialogActions>
    </form>
  );
}
