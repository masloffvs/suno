import { motion, useReducedMotion } from "framer-motion";
import { CircleAlert, CircleCheck, Info, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export type ToastTone = "info" | "success" | "error" | "pending";
export type ToastAction = { label: string; onClick: () => void };
export type ToastData = {
  id: string;
  /** Changes whenever the content is replaced, so the time starts over. */
  version: number;
  tone: ToastTone;
  title: string;
  description?: string;
  action?: ToastAction;
  /** Milliseconds on screen; 0 stays until it is closed. */
  duration: number;
};

/** `alert` is the tone of `.suno-alert`, which gives the dim background. */
const tones = {
  info: { Icon: Info, alert: "info", icon: "text-info" },
  success: { Icon: CircleCheck, alert: "success", icon: "text-success" },
  error: { Icon: CircleAlert, alert: "danger", icon: "text-danger" },
  pending: {
    Icon: LoaderCircle,
    alert: "info",
    icon: "text-leaf motion-safe:animate-spin",
  },
};

/** One notice in the stack of ToastProvider, which owns it. */
export function ToastCard({
  toast,
  paused,
  onExpire,
  onClose,
  onAction,
}: {
  toast: ToastData;
  paused: boolean;
  onExpire: (id: string) => void;
  onClose: (id: string) => void;
  onAction: (toast: ToastData) => void;
}) {
  const { system } = useLocale();
  const reduced = useReducedMotion();
  const { Icon, alert, icon } = tones[toast.tone];
  const { id, version, duration } = toast;
  const left = useRef({ version, ms: duration });

  useEffect(() => {
    if (left.current.version !== version)
      left.current = { version, ms: duration };
    if (paused || !duration) return;
    const started = Date.now();
    // After a pause there is still a moment to see what is about to go.
    const timer = setTimeout(
      () => onExpire(id),
      Math.max(left.current.ms, 1000),
    );
    return () => {
      clearTimeout(timer);
      left.current.ms -= Date.now() - started;
    };
  }, [id, version, duration, paused, onExpire]);

  return (
    <motion.li
      layout={reduced ? false : "position"}
      initial={{ opacity: 0, y: reduced ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.94 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      data-toast={id}
      data-tone={alert}
      className="suno-alert pointer-events-auto flex items-start gap-2 rounded-[14px] px-3 py-2.5 text-xs shadow-[0_10px_28px_rgb(0_0_0/22%)]"
    >
      <Icon size={16} aria-hidden="true" className={`mt-px shrink-0 ${icon}`} />
      <div className="min-w-0 flex-1 space-y-1 wrap-anywhere">
        <span className="sr-only">{system.toast[toast.tone]}: </span>
        <p className="font-semibold">{toast.title}</p>
        {toast.description && (
          <p className="text-muted">{toast.description}</p>
        )}
        {toast.action && (
          <div className="pt-1">
            <Button tone="secondary" onClick={() => onAction(toast)}>
              {toast.action.label}
            </Button>
          </div>
        )}
      </div>
      <div className="-my-1 -mr-1.5">
        <IconButton label={system.toast.close} onClick={() => onClose(id)}>
          <X size={14} />
        </IconButton>
      </div>
    </motion.li>
  );
}
