/** A table as it is described before it exists. */
export type TableSchema = {
  name: string;
  columns: SchemaColumn[];
  /** The quick search columns together must not repeat. */
  uniqueKey: boolean;
  /** `null` keeps records forever. */
  keepDays: number | null;
};

export type SchemaColumn = {
  /** Stays the same while the column is renamed and moved. */
  id: string;
  name: string;
  type: string;
  required: boolean;
  search: boolean;
};

export type ColumnType = {
  value: string;
  label: string;
  /** `false` when such a column cannot be searched quickly. */
  searchable?: boolean;
};

/** The types the kit knows; an app may pass its own. */
export const columnTypes = [
  "text",
  "number",
  "boolean",
  "date",
  "datetime",
  "json",
] as const;

export function newColumn(name = "", type = "text"): SchemaColumn {
  const id = Math.random().toString(36).slice(2, 10);
  return { id, name, type, required: false, search: false };
}

export function emptySchema(): TableSchema {
  return { name: "", columns: [newColumn()], uniqueKey: false, keepDays: null };
}

const key = (name: string) => name.trim().toLocaleLowerCase();

/** Ids of the columns whose name an earlier column already has. */
export function repeatedColumns(columns: readonly SchemaColumn[]) {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const column of columns) {
    const name = key(column.name);
    if (!name) continue;
    if (seen.has(name)) repeated.add(column.id);
    seen.add(name);
  }
  return repeated;
}

export type SchemaProblem = {
  kind: "name" | "columns" | "unnamed" | "duplicate" | "days";
  /** The column to fix. */
  column?: string;
};

/** What stands between the schema and a table, the first thing first. */
export function schemaProblem(schema: TableSchema): SchemaProblem | null {
  if (!schema.name.trim()) return { kind: "name" };
  if (!schema.columns.length) return { kind: "columns" };
  const unnamed = schema.columns.find((column) => !column.name.trim());
  if (unnamed) return { kind: "unnamed", column: unnamed.id };
  const [repeated] = repeatedColumns(schema.columns);
  if (repeated) return { kind: "duplicate", column: repeated };
  if (schema.keepDays !== null && !(schema.keepDays >= 1))
    return { kind: "days" };
  return null;
}

/** Rows of a CSV text; a quoted cell may hold the delimiter and new lines. */
function rows(text: string, delimiter: string) {
  const out: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    const row = out[out.length - 1]!;
    const last = row.length - 1;
    if (quoted) {
      if (char !== '"') row[last] += char;
      else if (text[i + 1] === '"') row[last] += text[++i];
      else quoted = false;
    } else if (char === '"' && !row[last]) quoted = true;
    else if (char === delimiter) row.push("");
    else if (char === "\n") out.push([""]);
    else if (char !== "\r") row[last] += char;
  }
  return out.filter((row) => row.some((cell) => cell.trim()));
}

function typeOf(value: unknown): string {
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";
  if (value !== null && typeof value === "object") return "json";
  const text = String(value).trim();
  // Not a number with a leading zero or plus: a code or a phone.
  if (/^-?(0|[1-9]\d{0,14})([.,]\d+)?$/.test(text)) return "number";
  if (/^(true|false|yes|no|да|нет)$/i.test(text)) return "boolean";
  if (/^(\d{4}-\d\d-\d\d|\d\d\.\d\d\.\d{4})$/.test(text)) return "date";
  if (/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(text)) return "datetime";
  return "text";
}

function column(name: string, values: unknown[]) {
  const filled = values.filter((v) => v !== null && v !== undefined && v !== "");
  const types = new Set(filled.map(typeOf));
  const made = newColumn(name, types.size === 1 ? [...types][0] : "text");
  // One example says nothing about whether a value may be missing.
  made.required = values.length > 1 && filled.length === values.length;
  return made;
}

/**
 * Columns guessed from an example: JSON (a record or a list of them), CSV or
 * cells copied from a spreadsheet with a header row, or just a list of names.
 */
export function inferColumns(text: string): SchemaColumn[] {
  const source = text.trim();
  if (!source) return [];
  if (/^[[{]/.test(source)) {
    try {
      const records = [JSON.parse(source)]
        .flat()
        .filter((item) => item && typeof item === "object");
      const names = new Set(records.flatMap((record) => Object.keys(record)));
      return [...names].map((name) =>
        column(
          name,
          records.map((record) => record[name]),
        ),
      );
    } catch {
      return [];
    }
  }
  const first = source.split("\n", 1)[0]!;
  const delimiter = ["\t", ";", ","].find((d) => first.includes(d));
  // Without a delimiter every line is a name.
  const [header = [], ...body] = delimiter
    ? rows(source, delimiter)
    : [source.split("\n")];
  const seen = new Set<string>();
  return header.flatMap((cell, i) => {
    const name = cell.trim();
    if (!name || seen.has(key(name))) return [];
    seen.add(key(name));
    return [
      column(
        name,
        body.map((row) => row[i]?.trim() ?? ""),
      ),
    ];
  });
}
