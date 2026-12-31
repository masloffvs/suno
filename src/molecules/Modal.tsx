import { useId, type ReactNode } from "react";
import { Dialog } from "../atoms/Dialog";
import { DialogHeader } from "./DialogHeader";

type Props = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
};
export function Modal({ open, title, children, onClose }: Props) {
  const id = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={id}
      className="w-[min(400px,92vw)] max-h-[90dvh]"
    >
      <div className="p-2">
        <DialogHeader id={id} title={title} onClose={onClose} />
        {children}
      </div>
    </Dialog>
  );
}
