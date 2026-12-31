import { useId, type ReactNode } from "react";

/** Goes onto the control and ties it to the words of its row. */
export type SettingControl = {
  id: string;
  "aria-describedby": string | undefined;
};

/**
 * What a setting is on the left, its control on the right; one under another
 * when narrow. Put it in a SettingsGroup.
 */
export function SettingRow({
  label,
  description,
  wide = false,
  children,
}: {
  label: string;
  description?: ReactNode;
  /** For a text field, which needs room of its own. */
  wide?: boolean;
  /** A function gets what ties a field to the label. */
  children: ReactNode | ((control: SettingControl) => ReactNode);
}) {
  const id = useId();
  const note = description ? id + "note" : undefined;
  const field = typeof children === "function";
  const Label = field ? "label" : "p";
  return (
    <div className="flex flex-col gap-2 py-2.5 text-xs @md:flex-row @md:items-center @md:justify-between @md:gap-4">
      <div className="min-w-0">
        <Label htmlFor={field ? id : undefined} className="font-medium">
          {label}
        </Label>
        {description && (
          <p id={note} className="text-muted">
            {description}
          </p>
        )}
      </div>
      <div
        className={`flex shrink-0 items-center gap-2 ${wide ? "@md:w-64" : ""}`}
      >
        {field ? children({ id, "aria-describedby": note }) : children}
      </div>
    </div>
  );
}
