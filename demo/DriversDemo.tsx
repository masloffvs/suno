import { useState } from "react";
import {
  Alert,
  Button,
  DriverPicker,
  useDatabaseDrivers,
  type BuiltInDriver,
} from "../src";

export function DriversDemo() {
  const drivers = useDatabaseDrivers();
  const [driver, setDriver] = useState<BuiltInDriver | null>("postgres");
  const [picked, setPicked] = useState("");
  return (
    <div className="space-y-3">
      {picked && (
        <Alert tone="success" title={`Выбран драйвер ${picked}`}>
          Это демо: дальше было бы подключение.
        </Alert>
      )}
      <DriverPicker
        drivers={drivers}
        value={driver}
        onChange={(next) => {
          setDriver(next);
          setPicked("");
        }}
        action={
          <Button
            onClick={() =>
              setPicked(drivers.find((d) => d.id === driver)!.name)
            }
          >
            Продолжить
          </Button>
        }
      />
    </div>
  );
}
