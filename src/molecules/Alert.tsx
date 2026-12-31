import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

const tones = {
  info: { Icon: Info, color: "text-info" },
  success: { Icon: CircleCheck, color: "text-success" },
  warning: { Icon: TriangleAlert, color: "text-warning" },
  danger: { Icon: CircleAlert, color: "text-danger" },
};
export type AlertTone = keyof typeof tones;

/** A message inside the page. Warnings and errors interrupt a screen reader. */
export function Alert({
  tone = "info",
  title,
  children,
  actions,
  onClose,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Buttons under the text. */
  actions?: ReactNode;
  /** Adds a close button. Hiding the alert is up to the owner. */
  onClose?: () => void;
}) {
  const { system } = useLocale();
  const { Icon, color } = tones[tone];
  return (
    <div
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
      data-tone={tone}
      className="suno-alert flex items-start gap-2 rounded-[14px] px-3 py-2.5 text-xs text-ink"
    >
      <Icon
        size={16}
        aria-hidden="true"
        className={`mt-px shrink-0 ${color}`}
      />
      <div className="min-w-0 flex-1 space-y-1 wrap-anywhere">
        <span className="sr-only">{system.alert[tone]}: </span>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
        {actions && (
          <div className="flex flex-wrap gap-1.5 pt-1">{actions}</div>
        )}
      </div>
      {onClose && (
        <div className="-my-1 -mr-1.5">
          <IconButton label={system.alert.close} onClick={onClose}>
            <X size={14} />
          </IconButton>
        </div>
      )}
    </div>
  );
}
