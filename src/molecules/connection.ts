import type { Driver } from "./DriverPicker";

export type ConnectionField =
  | "host"
  | "port"
  | "user"
  | "password"
  | "database"
  | "path"
  | "endpoint"
  | "region"
  | "bucket"
  | "accessKey"
  | "secretKey"
  | "brokers"
  | "url"
  | "token";

/**
 * How to reach a database, as plain data. A driver uses only some of the
 * fields; the others stay empty. With `mode: "string"` only `string` counts.
 */
export type Connection = Record<ConnectionField, string> & {
  mode: "fields" | "string";
  /** The whole address in one line. */
  string: string;
  tls: boolean;
};

export type ConnectionFieldSpec = {
  name: ConnectionField;
  required?: boolean;
  /** Typed hidden. */
  secret?: boolean;
  /** Share of a row, in sixths. */
  width: 2 | 3 | 4 | 6;
};

type Shape = { fields: ConnectionFieldSpec[]; tls: boolean };
type Known = Pick<Driver, "id" | "port" | "address">;

const login = (required = false): ConnectionFieldSpec[] => [
  { name: "user", width: 3, required },
  { name: "password", width: 3, secret: true },
];

const server = (database: boolean, user: boolean): Shape => ({
  fields: [
    { name: "host", width: 4, required: true },
    { name: "port", width: 2, required: true },
    { name: "database", width: 6, required: database },
    ...login(user),
  ],
  tls: true,
});

const web = (rest: ConnectionFieldSpec[]): Shape => ({
  fields: [{ name: "url", width: 6, required: true }, ...rest],
  tls: false,
});

const token: ConnectionFieldSpec = { name: "token", width: 6, secret: true };

const shapes: Record<string, Shape> = {
  postgres: server(true, true),
  mysql: server(true, true),
  clickhouse: server(false, false),
  mongodb: server(false, false),
  redis: server(false, false),
  sqlite: { fields: [{ name: "path", width: 6, required: true }], tls: false },
  elasticsearch: web(login()),
  victorialogs: web([token]),
  victoriametrics: web([token]),
  s3: {
    fields: [
      { name: "endpoint", width: 4 },
      { name: "region", width: 2 },
      { name: "bucket", width: 6, required: true },
      { name: "accessKey", width: 3, required: true },
      { name: "secretKey", width: 3, required: true, secret: true },
    ],
    tls: false,
  },
  kafka: {
    fields: [{ name: "brokers", width: 6, required: true }, ...login()],
    tls: true,
  },
};

/**
 * What a driver asks for. A driver of your own is asked like an SQL server if
 * it has a port, and for a URL and a token if it has none.
 */
export function connectionShape(driver: Known): Shape {
  return (
    shapes[driver.id] ?? (driver.port ? server(false, false) : web([token]))
  );
}

/** A blank connection, with the port and the address the driver suggests. */
export function emptyConnection(driver: Known): Connection {
  const value: Connection = {
    mode: "fields",
    string: "",
    host: "",
    port: "",
    user: "",
    password: "",
    database: "",
    path: "",
    endpoint: "",
    region: "",
    bucket: "",
    accessKey: "",
    secretKey: "",
    brokers: "",
    url: "",
    token: "",
    tls: false,
  };
  for (const { name } of connectionShape(driver).fields) {
    if (name === "host") value.host = "localhost";
    if (name === "port") value.port = String(driver.port ?? "");
    if (name === "brokers") value.brokers = `localhost:${driver.port ?? 9092}`;
    if (name === "url" && driver.address?.startsWith("http"))
      value.url = driver.address;
  }
  return value;
}

export type ConnectionProblem = {
  field: ConnectionField | "string";
  kind: "missing" | "port";
};

/** Everything wrong with a connection, in the order of the form. */
export function connectionProblems(
  driver: Known,
  value: Connection,
): ConnectionProblem[] {
  if (value.mode === "string")
    return value.string.trim() ? [] : [{ field: "string", kind: "missing" }];
  return connectionShape(driver).fields.flatMap(
    ({ name, required }): ConnectionProblem[] => {
      const text = value[name].trim();
      if (required && !text) return [{ field: name, kind: "missing" }];
      if (name === "port" && text) {
        const port = Number(text);
        if (!Number.isInteger(port) || port < 1 || port > 65535)
          return [{ field: name, kind: "port" }];
      }
      return [];
    },
  );
}
