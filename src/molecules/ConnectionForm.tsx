import { useId, useRef, useState, type ReactNode } from "react";
import { PlugZap } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { PasswordInput } from "../atoms/PasswordInput";
import { Segments } from "../atoms/Segments";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { Alert } from "./Alert";
import {
  connectionProblems,
  connectionShape,
  type Connection,
  type ConnectionField,
} from "./connection";
import type { Driver } from "./DriverPicker";
import { Field } from "./Field";

const widths = {
  2: "@md:col-span-2",
  3: "@md:col-span-3",
  4: "@md:col-span-4",
  6: "@md:col-span-6",
};

type Test =
  | { key: string; state: "running" }
  | { key: string; state: "ok" | "failed"; message: string };

/**
 * How to reach the chosen database: the fields its driver needs, or one
 * connection string, and a button that tries it.
 */
export function ConnectionForm<Id extends string>({
  driver,
  value,
  onChange,
  onTest,
  onSubmit,
  onBack,
  submitLabel,
  autoFocus = false,
}: {
  driver: Driver<Id>;
  /** Start with `emptyConnection(driver)`, and again for another driver. */
  value: Connection;
  onChange: (value: Connection) => void;
  /**
   * Try to connect. Resolve with a note, such as the server's version, or with
   * nothing; reject with the reason it failed. Without it there is no button.
   */
  onTest?: (value: Connection) => Promise<string | void>;
  /** Called only when nothing required is missing. Adds the main button. */
  onSubmit?: (value: Connection) => void;
  /** Adds a "Back" button. */
  onBack?: () => void;
  submitLabel?: ReactNode;
  autoFocus?: boolean;
}) {
  const { system } = useLocale();
  const text = system.connection;
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const run = useRef(0);
  const [test, setTest] = useState<Test | null>(null);
  // Errors wait for a first attempt, and belong to what was attempted.
  const [tried, setTried] = useState("");
  const attempt = `${driver.id}:${value.mode}`;
  // A result is about exactly these settings: any change hides it.
  const key = JSON.stringify([driver.id, value]);
  const shown = test?.key === key ? test : null;
  const running = shown?.state === "running";

  const shape = connectionShape(driver);
  const problems = connectionProblems(driver, value);
  const errors = new Map(
    tried === attempt
      ? problems.map((problem) => [
          problem.field,
          problem.kind === "port" ? text.badPort : text.missing,
        ])
      : [],
  );
  const modes = { fields: text.fields, string: text.string };
  // Only some fields need a word of explanation.
  const hints: Partial<Record<ConnectionField, string>> = text.hints;

  function change(patch: Partial<Connection>) {
    onChange({ ...value, ...patch });
  }
  /** Whether to go on; if not, puts the cursor where the trouble is. */
  function complete() {
    const first = problems[0];
    if (!first) return true;
    setTried(attempt);
    form.current
      ?.querySelector<HTMLInputElement>(`[data-field="${first.field}"]`)
      ?.focus();
    return false;
  }
  async function check() {
    if (!onTest || running || !complete()) return;
    const current = ++run.current;
    setTest({ key, state: "running" });
    let result: Test;
    try {
      result = { key, state: "ok", message: (await onTest(value)) || "" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result = { key, state: "failed", message };
    }
    // A slow answer to an older attempt must not replace a newer one.
    if (current === run.current) setTest(result);
  }

  const common = (name: ConnectionField | "string", first: boolean) => ({
    "data-field": name,
    autoFocus: autoFocus && first,
    spellCheck: false,
    autoCapitalize: "none",
    autoCorrect: "off",
  });
  const placeholders: Partial<Record<ConnectionField, string>> = {
    host: "localhost",
    port: String(driver.port ?? ""),
    database: driver.id === "redis" ? "0" : "",
    path: "data.db",
    endpoint: "https://s3.example.com",
    region: "us-east-1",
    brokers: `localhost:${driver.port ?? 9092}`,
    url: driver.address?.startsWith("http") ? driver.address : "https://",
  };

  return (
    <form
      ref={form}
      noValidate
      aria-labelledby={`${id}title`}
      className="@container mx-auto w-full max-w-3xl space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!onSubmit) return void check();
        if (complete()) onSubmit(value);
      }}
    >
      <div className="card-surface space-y-3 bg-panel p-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={`${id}title`} className="mr-auto text-sm font-semibold">
            {text.title}
          </h3>
          <div className="whitespace-nowrap">
            <Segments
              label={text.mode}
              values={[modes.fields, modes.string]}
              value={modes[value.mode]}
              onChange={(label) =>
                change({ mode: label === modes.string ? "string" : "fields" })
              }
            />
          </div>
        </div>

        {value.mode === "string" ? (
          <Field
            label={text.string}
            hint={text.stringHint}
            error={errors.get("string")}
            required
          >
            {(control) => (
              <PasswordInput
                {...control}
                {...common("string", true)}
                autoComplete="off"
                placeholder={driver.address}
                value={value.string}
                onChange={(event) => change({ string: event.target.value })}
              />
            )}
          </Field>
        ) : (
          // Keyed by driver, so that a shown password does not stay shown.
          <div
            key={driver.id}
            className="grid grid-cols-1 gap-3 @md:grid-cols-6"
          >
            {shape.fields.map(({ name, required, secret, width }, i) => (
              <div key={name} className={`min-w-0 ${widths[width]}`}>
                <Field
                  label={text.labels[name]}
                  hint={hints[name]}
                  error={errors.get(name)}
                  required={required}
                >
                  {(control) =>
                    secret ? (
                      <PasswordInput
                        {...control}
                        {...common(name, i === 0)}
                        // Not the user's password for this site.
                        autoComplete="new-password"
                        value={value[name]}
                        onChange={(event) =>
                          change({ [name]: event.target.value })
                        }
                      />
                    ) : (
                      <Input
                        {...control}
                        {...common(name, i === 0)}
                        autoComplete="off"
                        inputMode={name === "port" ? "numeric" : undefined}
                        placeholder={placeholders[name]}
                        value={value[name]}
                        className="h-9!"
                        onChange={(event) =>
                          change({
                            [name]:
                              name === "port"
                                ? event.target.value.replace(/\D/g, "")
                                : event.target.value,
                          })
                        }
                      />
                    )
                  }
                </Field>
              </div>
            ))}
          </div>
        )}

        {value.mode === "fields" && shape.tls && (
          <div className="flex items-center gap-3">
            <p className="mr-auto font-medium">{text.tls}</p>
            <Switch
              label={text.tls}
              checked={value.tls}
              onChange={(tls) => change({ tls })}
            />
          </div>
        )}
      </div>

      {/* Always there, so that what appears in it is read out. */}
      <div aria-live="polite" className="empty:hidden">
        {shown?.state === "running" ? (
          <p className="px-4 text-xs text-muted">{text.testing}</p>
        ) : shown ? (
          <Alert
            tone={shown.state === "ok" ? "success" : "danger"}
            title={shown.state === "ok" ? text.ok : text.failed}
          >
            {shown.message || undefined}
          </Alert>
        ) : null}
      </div>

      {(onBack || onTest || onSubmit) && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-1">
          {onBack && (
            <Button tone="secondary" className="mr-auto" onClick={onBack}>
              {text.back}
            </Button>
          )}
          {onTest && (
            <Button tone="secondary" disabled={running} onClick={check}>
              <PlugZap size={13} aria-hidden="true" />
              {text.test}
            </Button>
          )}
          {onSubmit && <Button type="submit">{submitLabel ?? text.next}</Button>}
        </div>
      )}
    </form>
  );
}
