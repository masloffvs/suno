import { useState } from "react";
import {
  Alert,
  Button,
  DriverGrid,
  DriverLogo,
  emptySchema,
  Input,
  SchemaEditor,
  Steps,
  useDatabaseDrivers,
  useLocale,
  type BuiltInDriver,
  type TableSchema,
} from "../src";
import {
  connectionShape,
  emptyConnection,
  type Connection,
} from "../src/molecules/connection";
import { ConnectionForm } from "../src/molecules/ConnectionForm";
import { useConnectionDemo } from "./ConnectionFormDemo";

const strings = {
  ru: {
    stages: "Этапы",
    steps: ["База и драйвер", "Подключение", "Разметка"],
    name: "Название базы",
    example: "например, shop",
    driver: "Драйвер",
    noName: "Назовите базу",
    noDriver: "Выберите драйвер",
    next: "Дальше",
    change: "Изменить",
    note: "Это демо: на самом деле никуда ничего не ушло.",
    created: (name: string, driver: string, table: string) =>
      `База «${name}» (${driver}) с таблицей «${table}» создана`,
  },
  en: {
    stages: "Stages",
    steps: ["Database and driver", "Connection", "Columns"],
    name: "Database name",
    example: "for example, shop",
    driver: "Driver",
    noName: "Name the database",
    noDriver: "Choose a driver",
    next: "Next",
    change: "Change",
    note: "This is a demo: nothing was actually sent anywhere.",
    created: (name: string, driver: string, table: string) =>
      `Database “${name}” (${driver}) with table “${table}” created`,
  },
};

export function SchemaDemo() {
  const drivers = useDatabaseDrivers();
  const { code } = useLocale();
  const t = code.startsWith("ru") ? strings.ru : strings.en;
  const { text: demo, test } = useConnectionDemo();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [driver, setDriver] = useState<BuiltInDriver | null>(null);
  // Kept per driver: trying another one and coming back loses nothing.
  const [connections, setConnections] = useState<
    Partial<Record<BuiltInDriver, Connection>>
  >({});
  const [schema, setSchema] = useState<TableSchema>(emptySchema);
  const [created, setCreated] = useState("");
  const chosen = drivers.find((d) => d.id === driver);
  // An SQL server has to be told the database: it was named in the first step.
  const named = chosen
    ? connectionShape(chosen).fields.some(
        (field) => field.name === "database" && field.required,
      )
    : false;
  const missing = !name.trim() ? t.noName : !chosen ? t.noDriver : "";

  return (
    <div className="space-y-3">
      {created && (
        <Alert tone="success" title={created}>
          {t.note}
        </Alert>
      )}
      <div className="mx-auto w-full max-w-6xl px-1">
        <Steps
          label={t.stages}
          steps={t.steps}
          current={step}
          onSelect={setStep}
        />
      </div>
      {step === 0 || !chosen ? (
        <form
          noValidate
          className="mx-auto w-full max-w-3xl space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!missing) setStep(1);
          }}
        >
          <div className="card-surface space-y-3 bg-panel p-4">
            <label htmlFor="database-name" className="block text-xs text-muted">
              {t.name}
            </label>
            <Input
              id="database-name"
              autoFocus
              value={name}
              placeholder={t.example}
              className="h-10! px-3! text-base! font-medium"
              onChange={(event) => {
                setName(event.target.value);
                setCreated("");
              }}
            />
          </div>
          <div className="card-surface space-y-3 bg-panel p-4">
            <h3 className="text-sm font-semibold">{t.driver}</h3>
            <DriverGrid drivers={drivers} value={driver} onChange={setDriver} />
          </div>
          <div className="flex items-center justify-end gap-3 px-1 text-xs">
            <p role="status" className="mr-auto text-muted">
              {missing}
            </p>
            <Button type="submit" disabled={Boolean(missing)}>
              {t.next}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div
            className={`mx-auto flex w-full items-center gap-2 px-1 text-xs ${step === 1 ? "max-w-3xl" : "max-w-6xl"}`}
          >
            <DriverLogo driver={chosen.id} className="w-10" />
            <p className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">
                {name}
              </span>
              <span className="text-muted">{chosen.name}</span>
            </p>
            {step === 2 && (
              <Button tone="secondary" onClick={() => setStep(0)}>
                {t.change}
              </Button>
            )}
          </div>
          {step === 1 ? (
            <>
              <ConnectionForm
                autoFocus
                driver={chosen}
                value={
                  connections[chosen.id] ?? {
                    ...emptyConnection(chosen),
                    database: named ? name.trim() : "",
                  }
                }
                onChange={(value) =>
                  setConnections({ ...connections, [chosen.id]: value })
                }
                onTest={test}
                onBack={() => setStep(0)}
                onSubmit={() => setStep(2)}
                submitLabel={t.next}
              />
              <p className="text-center text-xs text-muted">{demo.hint}</p>
            </>
          ) : (
            <SchemaEditor
              value={schema}
              onChange={setSchema}
              onSubmit={(table) => {
                setCreated(t.created(name, chosen.name, table.name));
                setSchema(emptySchema());
                setConnections({});
                setName("");
                setDriver(null);
                setStep(0);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
