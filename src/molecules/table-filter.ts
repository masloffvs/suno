import type { SchemaColumn } from "./schema";

export type FilterOperator =
  | "contains"
  | "notContains"
  | "startsWith"
  | "endsWith"
  | "equals"
  | "notEquals"
  | "greater"
  | "greaterOrEqual"
  | "less"
  | "lessOrEqual"
  | "between"
  | "empty"
  | "notEmpty";

/** What a column holds, as far as searching it goes. */
export type FilterKind =
  "text" | "number" | "boolean" | "date" | "datetime" | "json";

/** A SchemaColumn fits; `type` is one of FilterKind, any other is text. */
export type FilterColumn = Pick<SchemaColumn, "id" | "name" | "type">;

export type FilterCondition = {
  id: string;
  /** The id of the column, so that renaming it breaks nothing. */
  column: string;
  operator: FilterOperator;
  /**
   * As typed: "12,5", "2026-12-31", "2026-12-31T18:00" (local time), "true".
   * The lower bound of "between".
   */
  value: string;
  /** The upper bound of "between". */
  to?: string;
};

/** Plain data: keep it in state, in an address or in a saved view. */
export type TableFilter = {
  match: "all" | "any";
  conditions: FilterCondition[];
};

/** A finished condition with its values read, to build a server query from. */
export type ReadyCondition<C extends FilterColumn = FilterColumn> = {
  column: C;
  kind: FilterKind;
  operator: FilterOperator;
  /**
   * None for "empty" and "notEmpty", two for "between" (the lower first), else
   * one. A date is "YYYY-MM-DD", a datetime milliseconds since 1970.
   */
  values: (string | number | boolean)[];
};

const comparisons = [
  "greater",
  "greaterOrEqual",
  "less",
  "lessOrEqual",
] as const;
const presence = ["empty", "notEmpty"] as const;
const moments: readonly FilterOperator[] = [
  "equals",
  "notEquals",
  "less",
  "greater",
  "between",
  ...presence,
];

const operators: Record<FilterKind, readonly FilterOperator[]> = {
  text: [
    "contains",
    "notContains",
    "equals",
    "notEquals",
    "startsWith",
    "endsWith",
    ...presence,
  ],
  number: ["equals", "notEquals", ...comparisons, "between", ...presence],
  boolean: ["equals", ...presence],
  date: moments,
  datetime: moments,
  json: ["contains", "notContains", ...presence],
};

export function filterKind(type: string): FilterKind {
  return Object.hasOwn(operators, type) ? (type as FilterKind) : "text";
}

/** What a column of this type can be asked, the usual question first. */
export function filterOperators(type: string): readonly FilterOperator[] {
  return operators[filterKind(type)];
}

export function emptyFilter(): TableFilter {
  return { match: "all", conditions: [] };
}

/** A condition that is not applied until it gets a value. */
export function newCondition(column: FilterColumn): FilterCondition {
  return {
    id: Math.random().toString(36).slice(2, 10),
    column: column.id,
    operator: filterOperators(column.type)[0]!,
    value: "",
  };
}

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && !value.trim()) ||
  Number.isNaN(value);

/** "12.5", "12,5" and "1 200" are numbers; "12px" and "" are not. */
function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isNaN(value) ? null : value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value !== "string") return null;
  const text = value.replace(/\s/g, "").replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function toBoolean(value: unknown): boolean | null {
  const text = String(value).trim().toLowerCase();
  if (["true", "t", "1", "yes", "да"].includes(text)) return true;
  if (["false", "f", "0", "no", "нет"].includes(text)) return false;
  return null;
}

/** The calendar day: as a string has it written, else in local time. */
function toDay(value: unknown): string | null {
  if (typeof value === "string")
    return /^\s*(\d{4}-\d\d-\d\d)/.exec(value)?.[1] ?? null;
  if (!(value instanceof Date) && typeof value !== "number") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The moment in milliseconds, cut to the minute the inputs can show. */
function toMinute(value: unknown): number | null {
  let time = NaN;
  if (value instanceof Date || typeof value === "number") {
    time = new Date(value).getTime();
  } else if (typeof value === "string") {
    const text = value.trim();
    if (!/^\d{4}-\d\d-\d\d/.test(text)) return null;
    time = Date.parse(
      // A date alone would be read as UTC, and "+00" not at all.
      text.length === 10
        ? `${text}T00:00`
        : text.replace(" ", "T").replace(/(T.*[+-]\d\d)$/, "$1:00"),
    );
  }
  return Number.isNaN(time) ? null : Math.floor(time / 60_000) * 60_000;
}

/** A typed value; null while there is nothing to search for. */
function read(kind: FilterKind, typed: string) {
  switch (kind) {
    case "number":
      return toNumber(typed);
    case "boolean":
      return toBoolean(typed);
    case "date":
      return /^\d{4}-\d\d-\d\d$/.test(typed) ? typed : null;
    case "datetime":
      return toMinute(typed);
    default:
      return typed.trim() || null;
  }
}

/**
 * The conditions that are finished, in their order. One without a value, with a
 * value that cannot be read, with an operator its column does not have or with
 * a column that is gone is left out.
 */
export function readyConditions<C extends FilterColumn>(
  filter: TableFilter,
  columns: readonly C[],
): ReadyCondition<C>[] {
  return filter.conditions.flatMap((condition) => {
    const column = columns.find((c) => c.id === condition.column);
    if (!column) return [];
    const kind = filterKind(column.type);
    const { operator } = condition;
    if (!operators[kind].includes(operator)) return [];
    const typed =
      operator === "empty" || operator === "notEmpty"
        ? []
        : operator === "between"
          ? [condition.value, condition.to ?? ""]
          : [condition.value];
    const values = typed.map((value) => read(kind, value));
    if (!values.every((value) => value !== null)) return [];
    // Bounds given the other way round mean the same range.
    if (operator === "between" && values[0]! > values[1]!) values.reverse();
    return [{ column, kind, operator, values }];
  });
}

/** Whether a filled cell answers a positive question. */
function answers(
  { kind, operator, values }: ReadyCondition,
  cell: unknown,
): boolean {
  if (kind === "text" || kind === "json") {
    const text = (
      cell instanceof Date || typeof cell !== "object"
        ? String(cell instanceof Date ? cell.toISOString() : cell)
        : JSON.stringify(cell)
    ).toLowerCase();
    const wanted = String(values[0]).toLowerCase();
    if (operator === "startsWith") return text.startsWith(wanted);
    if (operator === "endsWith") return text.endsWith(wanted);
    if (operator === "equals" || operator === "notEquals")
      return text === wanted;
    return text.includes(wanted);
  }
  const found =
    kind === "number"
      ? toNumber(cell)
      : kind === "boolean"
        ? toBoolean(cell)
        : kind === "date"
          ? toDay(cell)
          : toMinute(cell);
  if (found === null) return false;
  const [first, second] = values as [typeof found, (typeof found)?];
  switch (operator) {
    case "greater":
      return found > first;
    case "greaterOrEqual":
      return found >= first;
    case "less":
      return found < first;
    case "lessOrEqual":
      return found <= first;
    case "between":
      return found >= first && found <= second!;
    default:
      return found === first;
  }
}

function matches(condition: ReadyCondition, cell: unknown) {
  const { operator } = condition;
  if (operator === "empty") return isEmpty(cell);
  if (operator === "notEmpty") return !isEmpty(cell);
  const hit = !isEmpty(cell) && answers(condition, cell);
  // "Is not" is everything that "is" leaves out, empty cells too.
  return operator === "notEquals" || operator === "notContains" ? !hit : hit;
}

const byName = (row: unknown, column: FilterColumn): unknown =>
  typeof row === "object" && row !== null && Object.hasOwn(row, column.name)
    ? (row as Record<string, unknown>)[column.name]
    : undefined;

/**
 * The rows that pass the filter; `rows` itself while no condition is finished.
 * A cell is `row[column.name]` unless `cell` says otherwise, as for rows that
 * are arrays. Text is compared without case. An empty cell (null, undefined,
 * blank) passes only "empty", "notEquals" and "notContains".
 */
export function filterRows<Row, C extends FilterColumn>(
  rows: readonly Row[],
  filter: TableFilter,
  columns: readonly C[],
  cell: (row: Row, column: C) => unknown = byName,
): readonly Row[] {
  const ready = readyConditions(filter, columns);
  if (!ready.length) return rows;
  return rows.filter((row) => {
    const passes = (condition: ReadyCondition<C>) =>
      matches(condition, cell(row, condition.column));
    return filter.match === "any" ? ready.some(passes) : ready.every(passes);
  });
}
