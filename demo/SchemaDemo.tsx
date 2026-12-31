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
  type BuiltInDriver,
  type TableSchema,
} from "../src";

export function SchemaDemo() {
  const drivers = useDatabaseDrivers();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [driver, setDriver] = useState<BuiltInDriver | null>(null);
  const [schema, setSchema] = useState<TableSchema>(emptySchema);
  const [created, setCreated] = useState("");
  const chosen = drivers.find((d) => d.id === driver);
  const missing = !name.trim()
    ? "Назовите базу"
    : !chosen
      ? "Выберите драйвер"
      : "";

  return (
    <div className="space-y-3">
      {created && (
        <Alert tone="success" title={created}>
          Это демо: на самом деле никуда ничего не ушло.
        </Alert>
      )}
      <div className="mx-auto w-full max-w-6xl px-1">
        <Steps
          label="Этапы"
          steps={["База и драйвер", "Разметка"]}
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
              Название базы
            </label>
            <Input
              id="database-name"
              autoFocus
              value={name}
              placeholder="например, shop"
              className="h-10! px-3! text-base! font-medium"
              onChange={(event) => {
                setName(event.target.value);
                setCreated("");
              }}
            />
          </div>
          <div className="card-surface space-y-3 bg-panel p-4">
            <h3 className="text-sm font-semibold">Драйвер</h3>
            <DriverGrid drivers={drivers} value={driver} onChange={setDriver} />
          </div>
          <div className="flex items-center justify-end gap-3 px-1 text-xs">
            <p role="status" className="mr-auto text-muted">
              {missing}
            </p>
            <Button type="submit" disabled={Boolean(missing)}>
              Дальше
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-1 text-xs">
            <DriverLogo driver={chosen.id} className="w-10" />
            <p className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">
                {name}
              </span>
              <span className="text-muted">{chosen.name}</span>
            </p>
            <Button tone="secondary" onClick={() => setStep(0)}>
              Изменить
            </Button>
          </div>
          <SchemaEditor
            value={schema}
            onChange={setSchema}
            onSubmit={(table) => {
              setCreated(
                `База «${name}» (${chosen.name}) с таблицей «${table.name}» создана`,
              );
              setSchema(emptySchema());
              setName("");
              setDriver(null);
              setStep(0);
            }}
          />
        </>
      )}
    </div>
  );
}
