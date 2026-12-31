import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";

/** A key or a token: hidden until asked for, and copied without showing. */
export function SecretField({
  label,
  value,
}: {
  /** Accessible name, such as "Server key". */
  label: string;
  value: string;
}) {
  const { system } = useLocale();
  const text = system.settings;
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<"" | "copied" | "failed">("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState(""), 2000);
  }
  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      <Input
        readOnly
        aria-label={label}
        type={visible ? "text" : "password"}
        value={value}
        className="min-w-0 font-mono"
      />
      <IconButton
        label={visible ? text.hide : text.show}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={14} /> : <Eye size={14} />}
      </IconButton>
      <IconButton label={text.copy} onClick={copy}>
        {state === "copied" ? <Check size={14} /> : <Copy size={14} />}
      </IconButton>
      <span role="status" className="sr-only">
        {state === "copied"
          ? text.copied
          : state === "failed"
            ? text.copyFailed
            : ""}
      </span>
    </div>
  );
}
