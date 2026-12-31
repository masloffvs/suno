import { useEffect, useId, useRef } from "react";
import { Reorder, useDragControls, useReducedMotion } from "framer-motion";
import { GripVertical, X } from "lucide-react";
import { Checkbox } from "../atoms/Checkbox";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";
import {
  inferColumns,
  newColumn,
  repeatedColumns,
  type ColumnType,
  type SchemaColumn,
} from "./schema";

// Narrow: the name on one line, the rest under it. Wide: a row of a table.
const cells =
  "grid grid-cols-[1.25rem_auto_1fr_1.5rem] items-center gap-x-2 gap-y-1 @lg:grid-cols-[1.25rem_minmax(0,1fr)_8rem_5rem_5rem_1.5rem]";

type RowProps = {
  column: SchemaColumn;
  number: number;
  types: readonly ColumnType[];
  inputId: string;
  repeated: boolean;
  only: boolean;
  onChange: (column: SchemaColumn) => void;
  onRemove: () => void;
  onNext: () => void;
  onMove: (by: 1 | -1) => void;
  onPasteMany: (columns: SchemaColumn[]) => void;
};

function Row({
  column,
  number,
  types,
  inputId,
  repeated,
  only,
  onChange,
  onRemove,
  onNext,
  onMove,
  onPasteMany,
}: RowProps) {
  const { system } = useLocale();
  const text = system.schema;
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const name = column.name.trim() || text.unnamed(number);
  const searchable =
    types.find((type) => type.value === column.type)?.searchable !== false;

  const check = (field: "required" | "search", disabled = false) => (
    <span className="flex items-center gap-1 @lg:justify-center">
      <Checkbox
        id={`${inputId}-${field}`}
        label={`${text[field]}: ${name}`}
        checked={column[field]}
        disabled={disabled}
        onChange={(value) => onChange({ ...column, [field]: value })}
      />
      <label
        htmlFor={`${inputId}-${field}`}
        className={`text-muted @lg:hidden ${disabled ? "opacity-40" : ""}`}
      >
        {text[field]}
      </label>
    </span>
  );

  return (
    <Reorder.Item
      value={column}
      dragListener={false}
      dragControls={controls}
      layout="position"
      transition={reduced ? { duration: 0 } : undefined}
      className="relative rounded-xl bg-panel py-1"
    >
      <div className={cells}>
        <button
          type="button"
          aria-label={text.move(name)}
          title={text.move(name)}
          className="grid h-7 cursor-grab touch-none place-items-center rounded text-muted hover:text-ink active:cursor-grabbing"
          onPointerDown={(event) => controls.start(event)}
          onKeyDown={(event) => {
            const by = { ArrowUp: -1, ArrowDown: 1 }[event.key] as 1 | -1;
            if (!by) return;
            event.preventDefault();
            onMove(by);
          }}
        >
          <GripVertical size={14} />
        </button>
        <Input
          id={inputId}
          aria-label={`${text.column} ${number}`}
          aria-invalid={repeated}
          placeholder={text.unnamed(number)}
          value={column.name}
          className="col-span-2 aria-invalid:text-danger @lg:col-span-1"
          onChange={(event) =>
            onChange({ ...column, name: event.target.value })
          }
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              onNext();
            } else if (event.key === "Backspace" && !column.name && !only) {
              event.preventDefault();
              onRemove();
            } else if (
              event.altKey &&
              (event.key === "ArrowUp" || event.key === "ArrowDown")
            ) {
              event.preventDefault();
              onMove(event.key === "ArrowUp" ? -1 : 1);
            }
          }}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData("text").trim();
            // Several names at once; one word is pasted as usual.
            if (!/[\n\t,;]/.test(pasted)) return;
            const found = inferColumns(pasted);
            if (!found.length) return;
            event.preventDefault();
            onPasteMany(found);
          }}
        />
        <Select
          aria-label={`${text.type}: ${name}`}
          value={column.type}
          className="col-start-2 w-32 @lg:col-start-auto @lg:w-full"
          onChange={(event) => {
            const type = event.target.value;
            const next = types.find((t) => t.value === type);
            onChange({
              ...column,
              type,
              search: column.search && next?.searchable !== false,
            });
          }}
        >
          {types.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap gap-x-3 @lg:contents">
          {check("required")}
          {check("search", !searchable)}
        </div>
        {/* Last in a wide row, at the end of the name's line in a narrow one. */}
        <div className="col-start-4 row-start-1 @lg:col-start-auto @lg:row-start-auto">
          <IconButton
            label={text.remove(name)}
            disabled={only}
            onClick={onRemove}
          >
            <X size={14} />
          </IconButton>
        </div>
      </div>
      {repeated && (
        <p role="alert" className="pl-7 text-[11px] text-danger">
          {text.duplicate}
        </p>
      )}
    </Reorder.Item>
  );
}

/**
 * The columns of a table: type a name, press Enter for the next one, drag to
 * reorder, or paste many names at once. Needs a `@container` around it.
 */
export function ColumnsEditor({
  columns,
  types,
  onChange,
  idPrefix,
}: {
  columns: SchemaColumn[];
  types: readonly ColumnType[];
  onChange: (columns: SchemaColumn[]) => void;
  /** The name field of a column has the id `${idPrefix}-${column.id}`. */
  idPrefix?: string;
}) {
  const { system } = useLocale();
  const text = system.schema;
  const own = useId();
  const prefix = idPrefix ?? own;
  const repeated = repeatedColumns(columns);
  /** A column to put the cursor in once it is on the screen. */
  const wanted = useRef<string | null>(null);
  useEffect(() => {
    if (!wanted.current) return;
    document.getElementById(`${prefix}-${wanted.current}`)?.focus();
    wanted.current = null;
  });

  return (
    <div className="text-xs">
      <div aria-hidden="true" className={`${cells} hidden! text-muted @lg:grid!`}>
        <span />
        <span>{text.column}</span>
        <span>{text.type}</span>
        <span className="text-center">{text.required}</span>
        <span className="text-center">{text.search}</span>
      </div>
      <Reorder.Group
        as="ul"
        axis="y"
        values={columns}
        onReorder={onChange}
        className="space-y-1 pt-1"
      >
        {columns.map((column, i) => (
          <Row
            key={column.id}
            column={column}
            number={i + 1}
            types={types}
            inputId={`${prefix}-${column.id}`}
            repeated={repeated.has(column.id)}
            only={columns.length === 1}
            onChange={(next) =>
              onChange(columns.map((c) => (c.id === next.id ? next : c)))
            }
            onRemove={() => {
              wanted.current = (columns[i - 1] ?? columns[i + 1])?.id ?? null;
              onChange(columns.filter((c) => c.id !== column.id));
            }}
            onNext={() => {
              const next = newColumn("", types[0]?.value);
              wanted.current = next.id;
              onChange(columns.toSpliced(i + 1, 0, next));
            }}
            onMove={(by) => {
              const to = i + by;
              if (to < 0 || to >= columns.length) return;
              const moved = columns.toSpliced(i, 1);
              moved.splice(to, 0, column);
              onChange(moved);
            }}
            onPasteMany={(found) => {
              // An untouched row gives its place to what was pasted.
              const keep = column.name.trim() ? 1 : 0;
              wanted.current = found[found.length - 1]!.id;
              onChange(columns.toSpliced(i + keep, 1 - keep, ...found));
            }}
          />
        ))}
      </Reorder.Group>
    </div>
  );
}
