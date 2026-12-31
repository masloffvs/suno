import { NavGroup } from "./NavGroup";
import { useId, useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

type Props<T extends string> = {
  brand?: ReactNode;
  footer?: ReactNode;
  items: readonly { id: T; group?: string; label: string; icon: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
};
export function Sidebar<T extends string>({
  brand,
  footer,
  items,
  value,
  onChange,
}: Props<T>) {
  const [collapsed, setCollapsed] = useState(false);
  const { system } = useLocale();
  const groups = useMemo(() => {
    const result = new Map<string, (typeof items)[number][]>();
    for (const item of items) {
      const group = item.group ?? "";
      if (!result.has(group)) result.set(group, []);
      result.get(group)!.push(item);
    }
    return [...result];
  }, [items]);
  const id = useId();
  const reduced = useReducedMotion();
  const transition = {
    duration: reduced ? 0 : 0.22,
    ease: "easeInOut" as const,
  };
  return (
    <motion.nav
      aria-label={system.sidebar.label}
      initial={false}
      animate={{ width: collapsed ? 48 : 196 }}
      transition={transition}
      className="flex flex-col max-w-12 shrink-0 bg-black text-white [--color-muted:#aaa] [--color-ink:white] [--color-line:#272727] [--button-face:#303030] [--button-glint:rgb(255_255_255/15%)] p-1.5 sm:max-w-none overflow-y-auto"
    >
      <div className="relative space-y-1">
        {brand && (
          <div className="mb-3 grid h-8 place-items-center text-accent">
            {brand}
          </div>
        )}
        <div className="relative hidden h-8 items-center justify-end overflow-hidden px-1 sm:flex">
          <motion.span
            initial={false}
            animate={{ opacity: collapsed ? 0 : 1 }}
            transition={{ duration: reduced ? 0 : 0.12 }}
            className="absolute left-2 text-[11px] text-muted pointer-events-none"
          >
            {system.sidebar.title}
          </motion.span>
          <IconButton
            label={collapsed ? system.sidebar.expand : system.sidebar.collapse}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={15} />
            ) : (
              <PanelLeftClose size={15} />
            )}
          </IconButton>
        </div>
        {groups.map(([group, links]) => {
          const buttons = links.map((item) => (
            <motion.button
              type="button"
              key={item.id}
              title={item.label}
              aria-label={item.label}
              aria-current={value === item.id ? "page" : undefined}
              onClick={() => onChange(item.id)}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              className="relative flex h-8 w-full items-center gap-2 rounded-xl px-2.5 text-xs text-neutral-400 hover:bg-neutral-900 aria-[current=page]:font-medium aria-[current=page]:text-forest"
            >
              {value === item.id && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : id}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 440, damping: 34 }
                  }
                  className="absolute inset-0 rounded-xl bg-accent"
                />
              )}
              <span className="relative shrink-0">{item.icon}</span>
              <motion.span
                initial={false}
                animate={{
                  opacity: collapsed ? 0 : 1,
                  x: collapsed && !reduced ? -8 : 0,
                }}
                transition={transition}
                className="relative hidden overflow-hidden whitespace-nowrap sm:inline"
              >
                {item.label}
              </motion.span>
            </motion.button>
          ));
          return group ? (
            <NavGroup
              key={group}
              label={group}
              active={links.some((item) => item.id === value)}
              collapsed={collapsed}
            >
              {buttons}
            </NavGroup>
          ) : (
            <div key={group}>{buttons}</div>
          );
        })}
      </div>
      <div className="mt-auto flex justify-center pt-3 pb-1">{footer}</div>
    </motion.nav>
  );
}
