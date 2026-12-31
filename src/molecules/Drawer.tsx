import { useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { Dialog } from "../atoms/Dialog";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

type Props = {
  id: string;
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
};
export function Drawer({ id, open, onClose, title, children, footer }: Props) {
  const heading = useId();
  const { system } = useLocale();
  return (
    <Dialog
      id={id}
      open={open}
      onClose={onClose}
      placement="right"
      aria-labelledby={heading}
    >
      <header className="flex items-center justify-between px-4 py-3">
        <h2 className="text-sm font-semibold" id={heading}>
          {title}
        </h2>
        <IconButton label={system.drawer.close} onClick={onClose}>
          <X size={16} />
        </IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
      {footer && <footer className="p-4">{footer}</footer>}
    </Dialog>
  );
}
