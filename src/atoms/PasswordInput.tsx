import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./Input";
import { IconButton } from "./IconButton";
import { useLocale } from "../i18n";

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const { system } = useLocale();
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className="h-9! pr-9!"
      />
      <div className="absolute top-1/2 right-1.5 -translate-y-1/2">
        <IconButton
          label={visible ? system.password.hide : system.password.show}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <Icon size={15} />
        </IconButton>
      </div>
    </div>
  );
}
