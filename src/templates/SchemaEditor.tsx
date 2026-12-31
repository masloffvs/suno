import { useId, useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Segments } from "../atoms/Segments";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { ColumnImport } from "../molecules/ColumnImport";
import { ColumnsEditor } from "../molecules/ColumnsEditor";
import { SchemaPreview } from "../molecules/SchemaPreview";
import {
  columnTypes,
  newColumn,
  schemaProblem,
  type ColumnType,
  type TableSchema,
} from "../molecules/schema";

const PRESETS = [null, 30, 90, 365];
const block = "card-surface space-y-3 bg-panel p-4";

/**
 * Describe a new table: its name, columns, unique key and how long records
 * live, with made-up records beside it.
 */
export function SchemaEditor({
  value,
  onChange,
  onSubmit,
  types: given,
  busy = false,
  error,
  submitLabel,
}: {
  value: TableSchema;
  onChange: (schema: TableSchema) => void;
  /** Called only for a schema with nothing wrong in it. */
  onSubmit: (schema: TableSchema) => void;
  types?: readonly ColumnType[];
  busy?: boolean;
  /** Why creating failed. */
  error?: string;
  submitLabel?: string;
}) {
  const { system } = useLocale();
  const text = system.schema;
  const id = useId();
  const [importing, setImporting] = useState(false);
  const [custom, setCustom] = useState(!PRESETS.includes(value.keepDays));
  const types =
    given ?? columnTypes.map((type) => ({
      value: type,
      label: text.types[type],
      searchable: type !== "json",
    }));
  const problem = schemaProblem(value);
  const searched = value.columns.filter((column) => column.search);

  function change(patch: Partial<TableSchema>) {
    const next = { ...value, ...patch };
    // A key of no columns is no key.
    if (!next.columns.some((column) => column.search)) next.uniqueKey = false;
    onChange(next);
  }
  function submit() {
    if (!problem) return onSubmit(value);
    // Put the cursor where the trouble is.
    const field = problem.column
      ? `${id}-${problem.column}`
      : `${id}-${problem.kind}`;
    document.getElementById(field)?.focus();
  }

  const labels = PRESETS.map((days) =>
    days === null ? text.forever : text.days(days),
  );

  return (
    <div className="@container mx-auto w-full max-w-6xl">
      <div className="flex flex-col gap-3 @4xl:flex-row @4xl:items-start">
        <form
          noValidate
          className="@container min-w-0 space-y-3 @4xl:flex-[3]"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className={block}>
            <label htmlFor={`${id}-name`} className="block text-xs text-muted">
              {text.tableName}
            </label>
            <Input
              id={`${id}-name`}
              autoFocus
              value={value.name}
              placeholder={text.tableNamePlaceholder}
              className="h-10! px-3! text-base! font-medium"
              onChange={(event) => change({ name: event.target.value })}
            />
          </div>

          <div className={block}>
            <h3 className="text-sm font-semibold">{text.columns}</h3>
            <ColumnsEditor
              idPrefix={id}
              columns={value.columns}
              types={types}
              onChange={(columns) => change({ columns })}
            />
            {importing ? (
              <ColumnImport
                types={types}
                onCancel={() => setImporting(false)}
                onAdd={(found) => {
                  // Rows left empty give way to what was found.
                  const named = value.columns.filter((c) => c.name.trim());
                  const taken = new Set(
                    named.map((c) => c.name.trim().toLocaleLowerCase()),
                  );
                  change({
                    columns: [
                      ...named,
                      ...found.filter(
                        (c) => !taken.has(c.name.toLocaleLowerCase()),
                      ),
                    ],
                  });
                  setImporting(false);
                }}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  tone="secondary"
                  id={`${id}-columns`}
                  onClick={() =>
                    change({
                      columns: [
                        ...value.columns,
                        newColumn("", types[0]?.value),
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  {text.add}
                </Button>
                <Button tone="secondary" onClick={() => setImporting(true)}>
                  <Sparkles size={13} />
                  {text.fromSample}
                </Button>
              </div>
            )}
            <p className="text-[11px] text-muted">{text.help}</p>
          </div>

          <div className={`${block} text-xs`}>
            <div className="flex items-center gap-3">
              <div className="mr-auto">
                <p className="font-medium">{text.uniqueKey}</p>
                <p className="text-muted">
                  {searched.length
                    ? text.uniqueHelp(
                        searched
                          .map((c) => c.name.trim() || text.column)
                          .join(" + "),
                      )
                    : text.uniqueNeeds}
                </p>
              </div>
              <div
                className={
                  searched.length ? "" : "pointer-events-none opacity-40"
                }
                inert={!searched.length}
              >
                <Switch
                  label={text.uniqueKey}
                  checked={value.uniqueKey}
                  onChange={(uniqueKey) => change({ uniqueKey })}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto font-medium">{text.keep}</p>
              <div className="whitespace-nowrap">
                <Segments
                  label={text.keep}
                  values={[...labels, text.custom]}
                  value={
                    custom
                      ? text.custom
                      : labels[PRESETS.indexOf(value.keepDays)]!
                  }
                  onChange={(label) => {
                    const i = labels.indexOf(label);
                    setCustom(i < 0);
                    if (i >= 0) change({ keepDays: PRESETS[i]! });
                    else change({ keepDays: value.keepDays ?? 7 });
                  }}
                />
              </div>
              {custom && (
                <Input
                  id={`${id}-days`}
                  type="number"
                  min={1}
                  aria-label={text.daysLabel}
                  value={value.keepDays || ""}
                  className="w-20!"
                  onChange={(event) =>
                    change({
                      keepDays: Math.floor(Number(event.target.value)),
                    })
                  }
                />
              )}
            </div>
          </div>

          <div className="card-surface sticky bottom-3 z-10 flex flex-wrap items-center gap-2 bg-panel px-4 py-2 text-xs shadow-lg">
            <p
              role="status"
              className={`mr-auto ${error ? "text-danger" : "text-muted"}`}
            >
              {error || (problem ? text.problems[problem.kind] : text.ready)}
            </p>
            <Button
              type="submit"
              disabled={busy}
              className={problem ? "opacity-60" : ""}
            >
              {busy ? text.creating : (submitLabel ?? text.create)}
            </Button>
          </div>
        </form>
        <div className="min-w-0 @4xl:sticky @4xl:top-14 @4xl:flex-[2]">
          <SchemaPreview columns={value.columns} types={types} />
        </div>
      </div>
    </div>
  );
}
