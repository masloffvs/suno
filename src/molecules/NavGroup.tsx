import { type ReactNode, useEffect, useState, useId } from "react";
import { ChevronDown } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

export function NavGroup({
  label,
  active,
  collapsed,
  children,
}: {
  label: string;
  active: boolean;
  collapsed: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const reduced = useReducedMotion();
  const id = useId();
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);
  return (
    <div>
      {!collapsed && (
        <button
          type="button"
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="hidden h-8 w-full items-center justify-between whitespace-nowrap px-2 text-xs font-medium text-neutral-300 hover:text-white sm:flex"
        >
          {label}
          <ChevronDown
            size={13}
            className={`motion-safe:transition-transform ${open ? "" : "-rotate-90"}`}
          />
        </button>
      )}
      <motion.div
        id={id}
        initial={false}
        animate={{ height: open || collapsed ? "auto" : 0 }}
        transition={{ duration: reduced ? 0 : 0.18 }}
        className={`space-y-0.5 overflow-hidden max-sm:h-auto! ${!open && !collapsed ? "sm:invisible" : ""} ${collapsed ? "" : "sm:pl-2"}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
