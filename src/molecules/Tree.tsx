import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Checkbox } from "../atoms/Checkbox";
import type { SelectionKey } from "../hooks/use-selection";
import { useLocale } from "../i18n";

export type TreeNode<K extends SelectionKey = string> = {
  id: K;
  label: string;
  icon?: ReactNode;
  /** Shown at the end of the row. */
  meta?: ReactNode;
  /** Leave out for a leaf. */
  children?: TreeNode<K>[];
};

type Item<K extends SelectionKey> = {
  node: TreeNode<K>;
  level: number;
  position: number;
  size: number;
  parent?: K;
};

function visibleItems<K extends SelectionKey>(
  nodes: TreeNode<K>[],
  open: ReadonlySet<K>,
  level = 1,
  parent?: K,
): Item<K>[] {
  return nodes.flatMap((node, index) => [
    { node, level, parent, position: index + 1, size: nodes.length },
    ...(node.children && open.has(node.id)
      ? visibleItems(node.children, open, level + 1, node.id)
      : []),
  ]);
}

function leaves<K extends SelectionKey>(node: TreeNode<K>): K[] {
  return node.children ? node.children.flatMap(leaves) : [node.id];
}

export function Tree<K extends SelectionKey>({
  label,
  nodes,
  defaultExpanded = [],
  checked,
  onCheck,
  onAction,
}: {
  label: string;
  nodes: TreeNode<K>[];
  defaultExpanded?: readonly K[];
  /** Ids of checked leaves. Pass it to get checkboxes. */
  checked?: ReadonlySet<K>;
  /** Called with leaf ids: checking a branch checks everything under it. */
  onCheck?: (ids: K[], next: boolean) => void;
  /** A leaf was clicked or Enter was pressed on it. */
  onAction?: (node: TreeNode<K>) => void;
}) {
  const [open, setOpen] = useState(() => new Set(defaultExpanded));
  const { system } = useLocale();
  const [focused, setFocused] = useState<K>();
  const elements = useRef(new Map<K, HTMLElement>());
  const items = visibleItems(nodes, open);
  // One tab stop: the last focused row, or the first if that one is hidden.
  const current = items.some((item) => item.node.id === focused)
    ? focused
    : items[0]?.node.id;

  function expand(id: K, next: boolean) {
    setOpen((previous) => {
      const result = new Set(previous);
      if (next) result.add(id);
      else result.delete(id);
      return result;
    });
  }
  function focus(id: K | undefined) {
    if (id === undefined) return;
    setFocused(id);
    elements.current.get(id)?.focus();
  }
  function state(node: TreeNode<K>) {
    const ids = leaves(node);
    const count = checked ? ids.filter((id) => checked.has(id)).length : 0;
    return {
      ids,
      all: count > 0 && count === ids.length,
      some: count > 0 && count < ids.length,
    };
  }
  function check(node: TreeNode<K>) {
    const { ids, all } = state(node);
    onCheck?.(ids, !all);
  }
  function activate(node: TreeNode<K>) {
    if (node.children) expand(node.id, !open.has(node.id));
    else if (onAction) onAction(node);
    else if (checked) check(node);
  }
  function keyDown(event: KeyboardEvent, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { node, parent } = items[index];
    const branch = Boolean(node.children);
    const expanded = open.has(node.id);
    if (event.key === "ArrowDown") focus(items[index + 1]?.node.id);
    else if (event.key === "ArrowUp") focus(items[index - 1]?.node.id);
    else if (event.key === "Home") focus(items[0]?.node.id);
    else if (event.key === "End") focus(items.at(-1)?.node.id);
    else if (event.key === "ArrowRight") {
      if (branch && !expanded) expand(node.id, true);
      else if (branch && node.children!.length) focus(items[index + 1].node.id);
    } else if (event.key === "ArrowLeft") {
      if (branch && expanded) expand(node.id, false);
      else focus(parent);
    } else if (event.key === "Enter") activate(node);
    else if (event.key === " " && checked) check(node);
    else return;
    event.preventDefault();
  }

  return (
    <ul
      role="tree"
      aria-label={label}
      aria-multiselectable={checked ? true : undefined}
      className="px-1.5 text-xs select-none"
    >
      {items.map(({ node, level, position, size }, index) => {
        const branch = Boolean(node.children);
        const expanded = open.has(node.id);
        const { all, some } = state(node);
        return (
          <li
            key={node.id}
            role="treeitem"
            aria-level={level}
            aria-posinset={position}
            aria-setsize={size}
            aria-expanded={branch ? expanded : undefined}
            aria-checked={checked ? (some ? "mixed" : all) : undefined}
            tabIndex={node.id === current ? 0 : -1}
            ref={(element) => {
              if (element) elements.current.set(node.id, element);
              else elements.current.delete(node.id);
            }}
            onFocus={() => setFocused(node.id)}
            onKeyDown={(event) => keyDown(event, index)}
            onClick={() => activate(node)}
            style={{ paddingLeft: (level - 1) * 18 + 6 }}
            className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-lg pr-2 ${all ? "bg-accent/25" : "hover:bg-paper"}`}
          >
            <ChevronRight
              size={13}
              aria-hidden="true"
              className={`shrink-0 text-muted motion-safe:transition-transform ${branch ? "" : "invisible"} ${expanded ? "rotate-90" : ""}`}
            />
            {checked && (
              <span
                className="inline-flex"
                onClick={(event) => event.stopPropagation()}
              >
                <Checkbox
                  label={system.tree.select(node.label)}
                  tabIndex={-1}
                  checked={all}
                  mixed={some}
                  onChange={() => check(node)}
                />
              </span>
            )}
            {node.icon}
            <span
              className={`min-w-0 flex-1 truncate ${branch ? "font-medium" : ""}`}
            >
              {node.label}
            </span>
            {node.meta && (
              <span className="shrink-0 text-muted tabular-nums">
                {node.meta}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
