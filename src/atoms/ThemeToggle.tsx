import { Moon, Sun } from "lucide-react";
import { Button } from "./Button";
import { useLocale } from "../i18n";
export function ThemeToggle({
  dark,
  onToggle,
}: {
  dark: boolean;
  onToggle: () => void;
}) {
  const Icon = dark ? Sun : Moon;
  const { system } = useLocale();
  return (
    <Button
      tone="secondary"
      className="w-7 shrink-0 px-0!"
      aria-label={system.theme.label}
      aria-pressed={dark}
      title={dark ? system.theme.toLight : system.theme.toDark}
      onClick={onToggle}
    >
      <Icon size={15} />
    </Button>
  );
}
