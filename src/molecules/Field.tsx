import { useId, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";

/** Goes onto the control and ties it to the label and the message. */
export type FieldControl = {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": boolean;
  "aria-required": boolean | undefined;
};

/**
 * A labelled control with a hint, or an error in its place:
 * <Field label="Email" error={error}>{(control) => <Input {...control} />}</Field>
 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  /** Any non-empty value marks the control as invalid. */
  error?: ReactNode;
  required?: boolean;
  children: (control: FieldControl) => ReactNode;
}) {
  const id = useId();
  const note = id + "note";
  const invalid = Boolean(error);
  return (
    <div className="grid content-start gap-1.5 text-xs">
      <label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger">
            {" *"}
          </span>
        )}
      </label>
      {children({
        id,
        "aria-describedby": invalid || hint ? note : undefined,
        "aria-invalid": invalid,
        "aria-required": required,
      })}
      {/* Always there: a live region is only heard if it existed before. */}
      <div id={note} aria-live="polite" className="empty:hidden">
        {invalid ? (
          <p className="suno-field-error flex items-start gap-1 text-danger">
            <CircleAlert
              size={13}
              aria-hidden="true"
              className="mt-px shrink-0"
            />
            {error}
          </p>
        ) : (
          hint && <p className="text-muted">{hint}</p>
        )}
      </div>
    </div>
  );
}
