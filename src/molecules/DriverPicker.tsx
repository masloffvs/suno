import type { ReactNode } from "react";
import { useLocale } from "../i18n";
import { DriverArt } from "./DriverArt";
import { DriverLogo } from "./DriverLogo";
import { ListPicker } from "./ListPicker";

export type DriverGroup =
  | "relational"
  | "analytics"
  | "document"
  | "keyvalue"
  | "observability"
  | "objects";

export type Driver<Id extends string = string> = {
  id: Id;
  name: string;
  group?: string;
  about?: string;
  /** Default port. */
  port?: number;
  /** What an address looks like. */
  address?: string;
  /** Instead of the kit's logo and drawing, for a driver of your own. */
  art?: ReactNode;
  disabled?: boolean;
};

const builtIn = [
  ["postgres", "PostgreSQL", "relational", 5432, "postgres://user@localhost:5432/db"],
  ["mysql", "MySQL", "relational", 3306, "mysql://user@localhost:3306/db"],
  ["sqlite", "SQLite", "relational", undefined, "file:data.db"],
  ["clickhouse", "ClickHouse", "analytics", 8123, "http://localhost:8123"],
  ["elasticsearch", "Elasticsearch", "analytics", 9200, "http://localhost:9200"],
  ["mongodb", "MongoDB", "document", 27017, "mongodb://localhost:27017/db"],
  ["redis", "Redis", "keyvalue", 6379, "redis://localhost:6379/0"],
  ["victorialogs", "VictoriaLogs", "observability", 9428, "http://localhost:9428"],
  ["victoriametrics", "VictoriaMetrics", "observability", 8428, "http://localhost:8428"],
  ["s3", "S3", "objects", undefined, "s3://bucket/prefix"],
  ["kafka", "Apache Kafka", "objects", 9092, "localhost:9092"],
] as const;

export type BuiltInDriver = (typeof builtIn)[number][0];

/** The drivers the kit has drawings for, described in the current language. */
export function useDatabaseDrivers(): Driver<BuiltInDriver>[] {
  const { system } = useLocale();
  const text = system.drivers;
  return builtIn.map(([id, name, group, port, address]) => ({
    id,
    name,
    group: text.groups[group],
    about: text.about[id],
    port,
    address,
  }));
}

/**
 * Choose where data lives: a searchable list of logos and a large drawing of
 * what is chosen.
 */
export function DriverPicker<Id extends string>({
  drivers,
  value,
  onChange,
  action,
}: {
  drivers: readonly Driver<Id>[];
  value: Id | null;
  onChange: (id: Id) => void;
  /** Under the description, such as a "Continue" button. */
  action?: ReactNode;
}) {
  const { system } = useLocale();
  const text = system.drivers;
  const chosen = drivers.find((driver) => driver.id === value);
  return (
    <div className="@container mx-auto w-full max-w-4xl">
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-start">
        <div className="card-surface min-w-0 bg-panel p-2 @xl:w-80 @xl:shrink-0">
          <ListPicker
            label={text.label}
            value={value}
            onChange={onChange}
            items={drivers.map((driver) => ({
              id: driver.id,
              title: driver.name,
              description: driver.about,
              group: driver.group,
              art: driver.art ?? <DriverLogo driver={driver.id} />,
              disabled: driver.disabled,
            }))}
          />
        </div>
        <div className="card-surface min-w-0 flex-1 bg-panel p-5 text-xs @xl:sticky @xl:top-14">
          {chosen ? (
            <div className="space-y-3">
              <div className="mx-auto max-w-sm [&>*]:w-full">
                {chosen.art ?? <DriverArt driver={chosen.id} />}
              </div>
              <div>
                <h3 className="text-xl font-semibold tracking-tight">
                  {chosen.name}
                </h3>
                {chosen.about && (
                  <p className="text-[13px] text-muted">{chosen.about}</p>
                )}
              </div>
              {(chosen.port || chosen.address) && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  {chosen.port && (
                    <>
                      <dt className="text-muted">{text.port}</dt>
                      <dd className="tabular-nums">{chosen.port}</dd>
                    </>
                  )}
                  {chosen.address && (
                    <>
                      <dt className="text-muted">{text.address}</dt>
                      <dd className="font-mono text-[11px] break-all">
                        {chosen.address}
                      </dd>
                    </>
                  )}
                </dl>
              )}
              {action}
            </div>
          ) : (
            <p className="py-12 text-center text-muted">{text.none}</p>
          )}
        </div>
      </div>
    </div>
  );
}
