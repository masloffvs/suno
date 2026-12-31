import { useState } from "react";
import {
  Alert,
  DriverGrid,
  useDatabaseDrivers,
  useLocale,
  type BuiltInDriver,
} from "../src";
import { emptyConnection, type Connection } from "../src/molecules/connection";
import { ConnectionForm } from "../src/molecules/ConnectionForm";

const strings = {
  ru: {
    driver: "Драйвер",
    save: "Сохранить",
    saved: (name: string) => `Подключение к ${name} сохранено`,
    note: "Это демо: на самом деле никуда ничего не ушло.",
    hint: "Демо никуда не подключается. Напишите «offline» в адресе, чтобы увидеть ошибку.",
    answer: "Демо: сервер будто бы ответил за 38 мс.",
    refused: "Демо: соединение отклонено, сервер не отвечает.",
  },
  en: {
    driver: "Driver",
    save: "Save",
    saved: (name: string) => `Connection to ${name} saved`,
    note: "This is a demo: nothing was actually sent anywhere.",
    hint: "The demo connects nowhere. Put “offline” into the address to see an error.",
    answer: "Demo: the server pretended to answer in 38 ms.",
    refused: "Demo: connection refused, the server does not answer.",
  },
};

export function useConnectionDemo() {
  const { code } = useLocale();
  const text = code.startsWith("ru") ? strings.ru : strings.en;
  /** Stands in for the consumer's backend. */
  function test(value: Connection) {
    const address =
      value.mode === "string"
        ? value.string
        : [value.host, value.url, value.brokers, value.endpoint, value.path]
            .concat(value.bucket)
            .join(" ");
    return new Promise<string>((resolve, reject) =>
      setTimeout(() => {
        if (address.includes("offline")) reject(new Error(text.refused));
        else resolve(text.answer);
      }, 900),
    );
  }
  return { text, test };
}

export function ConnectionFormDemo() {
  const drivers = useDatabaseDrivers();
  const { text, test } = useConnectionDemo();
  const [id, setId] = useState<BuiltInDriver>("postgres");
  // Each driver keeps what was typed for it.
  const [typed, setTyped] = useState<
    Partial<Record<BuiltInDriver, Connection>>
  >({});
  const [saved, setSaved] = useState("");
  const driver = drivers.find((d) => d.id === id)!;
  return (
    <div className="space-y-3">
      {saved && (
        <Alert
          tone="success"
          title={text.saved(saved)}
          onClose={() => setSaved("")}
        >
          {text.note}
        </Alert>
      )}
      <div className="card-surface mx-auto w-full max-w-3xl space-y-3 bg-panel p-4">
        <h3 className="text-sm font-semibold">{text.driver}</h3>
        <DriverGrid
          drivers={drivers}
          value={id}
          onChange={(next) => {
            setId(next);
            setSaved("");
          }}
        />
      </div>
      <ConnectionForm
        driver={driver}
        value={typed[id] ?? emptyConnection(driver)}
        onChange={(value) => {
          setTyped({ ...typed, [id]: value });
          setSaved("");
        }}
        onTest={test}
        onSubmit={() => setSaved(driver.name)}
        submitLabel={text.save}
      />
      <p className="text-center text-xs text-muted">{text.hint}</p>
    </div>
  );
}
