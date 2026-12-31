import { useEffect, useId, useRef, type ReactNode } from "react";
import { ListFilter, Plus, X } from "lucide-react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { Segments } from "../atoms/Segments";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";
import {
  emptyFilter,
  filterKind,
  filterOperators,
  newCondition,
  readyConditions,
  type FilterColumn,
  type FilterCondition,
  type FilterKind,
  type FilterOperator,
  type TableFilter,
} from "./table-filter";

const select = "w-full min-w-0 overflow-hidden whitespace-nowrap";

/** The field, or the two, that a condition is filled in with. */
function Values({
  column,
  condition,
  onChange,
}: {
  column: FilterColumn;
  condition: FilterCondition;
  onChange: (condition: FilterCondition) => void;
}) {
  const { system } = useLocale();
  const text = system.filterBuilder;
  const kind = filterKind(column.type);
  /** A number that will not be read; a lone sign is still being typed. */
  const unreadable = (typed: string) =>
    kind === "number" &&
    !/^\s*[+-]?\s*$/.test(typed) &&
    !readyConditions(
      {
        match: "all",
        conditions: [{ ...condition, operator: "equals", value: typed }],
      },
      [column],
    ).length;
  if (kind === "boolean")
    return (
      <Select
        aria-label={text.value}
        value={condition.value}
        className={select}
        onChange={(event) =>
          onChange({ ...condition, value: event.target.value })
        }
      >
        <option value="" disabled>
          {text.choose}
        </option>
        <option value="true">{text.yes}</option>
        <option value="false">{text.no}</option>
      </Select>
    );

  const field = (key: "value" | "to", label: string) => {
    const typed = condition[key] ?? "";
    return (
      <Input
        aria-label={label}
        placeholder={label}
        // Not type="number": it loses a half-typed "-" and a decimal comma.
        type={
          kind === "date"
            ? "date"
            : kind === "datetime"
              ? "datetime-local"
              : "text"
        }
        inputMode={kind === "number" ? "decimal" : undefined}
        autoComplete="off"
        aria-invalid={unreadable(typed)}
        className={`flex-1 ${kind === "datetime" ? "min-w-48" : kind === "date" ? "min-w-32" : "min-w-20"}`}
        value={typed}
        onChange={(event) =>
          onChange({ ...condition, [key]: event.target.value })
        }
      />
    );
  };

  if (condition.operator !== "between") return field("value", text.value);
  return (
    <>
      {field("value", text.from)}
      <span aria-hidden="true" className="text-muted">
        –
      </span>
      {field("to", text.to)}
    </>
  );
}

/**
 * Searching a table without SQL: conditions "column, operator, value", all of
 * them or any one. Put it above the table; while there are no conditions it is
 * one button. `filterRows` applies the value to rows that are in the browser,
 * `readyConditions` gives a server what to query.
 */
export function FilterBuilder({
  columns,
  value,
  onChange,
  label,
  summary,
}: {
  columns: readonly FilterColumn[];
  /** Start with `emptyFilter()`. */
  value: TableFilter;
  onChange: (value: TableFilter) => void;
  /** Accessible name of the whole. */
  label?: string;
  /** Said beside the buttons, such as how many rows were found. */
  summary?: ReactNode;
}) {
  const { system } = useLocale();
  const text = system.filterBuilder;
  const id = useId();
  const { conditions, match } = value;
  const filled = conditions.length > 0;
  const unfinished =
    conditions.length - readyConditions(value, columns).length > 0;
  /** An element to focus once it is on the screen. */
  const wanted = useRef<string | null>(null);
  useEffect(() => {
    if (!wanted.current) return;
    document.getElementById(wanted.current)?.focus();
    wanted.current = null;
  });

  const change = (next: FilterCondition) =>
    onChange({
      ...value,
      conditions: conditions.map((c) => (c.id === next.id ? next : c)),
    });

  function add() {
    // A column that is not asked about yet is the likely next one.
    const column =
      columns.find((c) => !conditions.some((x) => x.column === c.id)) ??
      columns[0];
    if (!column) return;
    const condition = newCondition(column);
    wanted.current = `${id}-${condition.id}`;
    onChange({ ...value, conditions: [...conditions, condition] });
  }

  function remove(at: number) {
    const next = conditions[at + 1] ?? conditions[at - 1];
    wanted.current = next ? `${id}-${next.id}` : `${id}-add`;
    onChange({ ...value, conditions: conditions.toSpliced(at, 1) });
  }

  function choose(condition: FilterCondition, columnId: string) {
    const type = (of: string) => columns.find((c) => c.id === of)?.type;
    const before = type(condition.column);
    const after = type(columnId)!;
    // A value only survives between columns that hold the same kind.
    change(
      before !== undefined && filterKind(before) === filterKind(after)
        ? { ...condition, column: columnId }
        : {
            id: condition.id,
            column: columnId,
            operator: filterOperators(after)[0]!,
            value: "",
          },
    );
  }

  const name = (kind: FilterKind, operator: FilterOperator) =>
    (kind === "date" || kind === "datetime"
      ? (text.dateOperators as Partial<Record<FilterOperator, string>>)[
          operator
        ]
      : undefined) ?? text.operators[operator];

  return (
    <div
      role="group"
      aria-label={label ?? text.label}
      className={`@container w-full min-w-0 text-xs ${filled ? "card-surface space-y-2.5 bg-panel p-3" : ""}`}
    >
      {conditions.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="text-muted">{text.match}</span>
          <Segments
            label={text.match}
            values={[text.all, text.any]}
            value={match === "any" ? text.any : text.all}
            onChange={(next) =>
              onChange({ ...value, match: next === text.any ? "any" : "all" })
            }
          />
        </div>
      )}
      {filled && (
        <ul className="space-y-2 @2xl:space-y-1.5">
          {conditions.map((condition, at) => {
            const column = columns.find((c) => c.id === condition.column);
            const kind = filterKind(column?.type ?? "text");
            const offered = column ? filterOperators(column.type) : [];
            const known = offered.includes(condition.operator);
            return (
              <li key={condition.id}>
                {/* Narrow: the value on its own line, under the question. */}
                <div
                  role="group"
                  aria-label={text.condition(at + 1)}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.5rem] items-center gap-1.5 @2xl:grid-cols-[2.5rem_minmax(0,11rem)_minmax(0,11rem)_minmax(0,1fr)_1.5rem]"
                  onKeyDown={(event) => {
                    // The picker may stand inside a form of the app.
                    if (
                      event.key === "Enter" &&
                      event.target instanceof HTMLInputElement
                    )
                      event.preventDefault();
                  }}
                >
                  <span className="col-span-3 px-1 text-muted @2xl:col-span-1">
                    {at === 0
                      ? text.where
                      : match === "any"
                        ? text.or
                        : text.and}
                  </span>
                  <Select
                    id={`${id}-${condition.id}`}
                    aria-label={text.column}
                    value={condition.column}
                    className={select}
                    onChange={(event) => choose(condition, event.target.value)}
                  >
                    {!column && (
                      <option value={condition.column} disabled>
                        {text.unknownColumn}
                      </option>
                    )}
                    {columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    aria-label={text.operator}
                    value={known ? condition.operator : ""}
                    disabled={!column}
                    className={select}
                    onChange={(event) =>
                      change({
                        ...condition,
                        operator: event.target.value as FilterOperator,
                      })
                    }
                  >
                    {!known && (
                      <option value="" disabled>
                        {text.choose}
                      </option>
                    )}
                    {offered.map((operator) => (
                      <option key={operator} value={operator}>
                        {name(kind, operator)}
                      </option>
                    ))}
                  </Select>
                  {column &&
                    known &&
                    condition.operator !== "empty" &&
                    condition.operator !== "notEmpty" && (
                      <div className="col-span-2 row-start-3 flex min-w-0 flex-wrap items-center gap-1.5 @2xl:col-span-1 @2xl:col-start-4 @2xl:row-start-1 @2xl:max-w-md">
                        <Values
                          column={column}
                          condition={condition}
                          onChange={change}
                        />
                      </div>
                    )}
                  <div className="col-start-3 row-start-2 @2xl:col-start-5 @2xl:row-start-1">
                    <IconButton
                      label={text.remove(at + 1)}
                      onClick={() => remove(at)}
                    >
                      <X size={14} />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <Button
          id={`${id}-add`}
          tone="secondary"
          disabled={!columns.length}
          onClick={add}
        >
          {filled ? (
            <Plus size={13} aria-hidden="true" />
          ) : (
            <ListFilter size={13} aria-hidden="true" />
          )}
          {filled ? text.add : text.start}
        </Button>
        {filled && (
          <Button
            tone="secondary"
            onClick={() => {
              wanted.current = `${id}-add`;
              onChange(emptyFilter());
            }}
          >
            {text.clear}
          </Button>
        )}
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-3 px-1 text-muted">
          {/* Always there: a live region is only heard if it existed. */}
          <p role="status" className="text-[11px] empty:hidden">
            {unfinished ? text.unfinished : ""}
          </p>
          <p role="status" className="tabular-nums empty:hidden">
            {summary}
          </p>
        </div>
      </div>
    </div>
  );
}
