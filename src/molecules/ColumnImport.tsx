import { useState } from "react";
import { Button } from "../atoms/Button";
import { useLocale } from "../i18n";
import { inferColumns, type ColumnType, type SchemaColumn } from "./schema";

/** Paste an example of the data and get its columns. */
export function ColumnImport({
  types,
  onAdd,
  onCancel,
}: {
  types: readonly ColumnType[];
  onAdd: (columns: SchemaColumn[]) => void;
  onCancel: () => void;
}) {
  const { system } = useLocale();
  const text = system.schema.sample;
  const [sample, setSample] = useState("");
  // A guess the app has no type for becomes its first type.
  const found = inferColumns(sample).map((column) =>
    types.some((type) => type.value === column.type)
      ? column
      : { ...column, type: types[0]!.value },
  );
  return (
    <div className="space-y-2 rounded-2xl bg-paper p-2 text-xs">
      <textarea
        autoFocus
        aria-label={text.label}
        placeholder={text.placeholder}
        value={sample}
        rows={5}
        spellCheck={false}
        className="block w-full resize-y rounded-[10px] bg-transparent p-2 font-mono text-[11px]"
        onChange={(event) => setSample(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          onCancel();
        }}
      />
      {found.length > 0 && (
        <ul className="flex flex-wrap gap-1 px-1">
          {found.map((column) => (
            <li key={column.id} className="rounded-md bg-panel px-2 py-0.5">
              {column.name}{" "}
              <span className="text-muted">
                {types.find((type) => type.value === column.type)?.label}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-end gap-2">
        <p role="status" className="mr-auto px-1 text-muted">
          {found.length
            ? text.found(found.length)
            : sample.trim() && text.nothing}
        </p>
        <Button tone="secondary" onClick={onCancel}>
          {text.cancel}
        </Button>
        <Button disabled={!found.length} onClick={() => onAdd(found)}>
          {text.add}
        </Button>
      </div>
    </div>
  );
}
