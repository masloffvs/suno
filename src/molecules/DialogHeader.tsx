import { X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

export function DialogHeader({
  id,
  title,
  onClose,
}: {
  id: string;
  title: string;
  onClose: () => void;
}) {
  const { system } = useLocale();
  return (
    <header className="flex items-center justify-between gap-2 px-3 py-1.5">
      <h2 id={id} className="text-sm font-semibold">
        {title}
      </h2>
      <IconButton label={system.dialog.close} onClick={onClose}>
        <X size={15} />
      </IconButton>
    </header>
  );
}
