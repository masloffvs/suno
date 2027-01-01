import { useId, useState } from "react";
import { Reorder, useDragControls, useReducedMotion } from "framer-motion";
import {
  Ban,
  Check,
  Copy,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import { Button } from "../atoms/Button";
import { Segments } from "../atoms/Segments";
import { Switch } from "../atoms/Switch";
import { useLocale } from "../i18n";
import { ActionMenu } from "./ActionMenu";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  shadowedRules,
  type AddressSet,
  type FirewallDirection,
  type FirewallRule,
} from "./firewall";
import { FirewallRuleForm, newFirewallRule } from "./FirewallRuleForm";
import { Modal } from "./Modal";

export const firewallLooks = {
  allow: { Icon: Check, tint: "bg-success/15 text-success" },
  deny: { Icon: Ban, tint: "bg-danger/15 text-danger" },
  reject: { Icon: Undo2, tint: "bg-warning/15 text-warning" },
};

type RowProps = {
  rule: FirewallRule;
  number: number;
  /** The earlier rule that leaves this one nothing to do. */
  over?: number;
  onToggle: (enabled: boolean) => void;
  onMove: (by: 1 | -1) => void;
  onEdit: () => void;
  onCopy: () => void;
  onRemove: () => void;
};

function Row({
  rule,
  number,
  over,
  onToggle,
  onMove,
  onEdit,
  onCopy,
  onRemove,
}: RowProps) {
  const { system, number: format } = useLocale();
  const text = system.firewall;
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const { Icon, tint } = firewallLooks[rule.action];
  const name = text.rule(format(number));
  const what = [
    rule.protocol === "any" ? "" : text.protocols[rule.protocol],
    rule.ports || (rule.protocol === "icmp" ? "" : text.anyPort),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Reorder.Item
      value={rule}
      dragListener={false}
      dragControls={controls}
      layout="position"
      transition={reduced ? { duration: 0 } : undefined}
      className="relative rounded-xl bg-paper"
    >
      <div
        className={`flex items-center gap-2 px-1 py-1.5 ${rule.enabled ? "" : "opacity-50"}`}
      >
        <button
          type="button"
          aria-label={text.move(name)}
          title={text.move(name)}
          className="grid h-8 w-5 shrink-0 cursor-grab touch-none place-items-center rounded text-muted hover:text-ink active:cursor-grabbing"
          onPointerDown={(event) => controls.start(event)}
          onKeyDown={(event) => {
            const by = { ArrowUp: -1, ArrowDown: 1 }[event.key] as 1 | -1;
            if (!by) return;
            event.preventDefault();
            onMove(by);
          }}
        >
          <GripVertical size={14} />
        </button>
        <span className="w-4 shrink-0 text-right text-muted tabular-nums">
          {format(number)}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-1 @md:w-24 @md:px-2 ${tint}`}
        >
          <Icon size={12} aria-hidden="true" />
          <span className="sr-only @md:not-sr-only">
            {text.actions[rule.action]}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate">
            <b className="font-medium">{what}</b>
            {rule.comment && (
              <span className="hidden text-muted @md:inline">
                {" "}
                · {rule.comment}
              </span>
            )}
          </p>
          {/* Narrow: a line each, or little of either would be left. */}
          {rule.comment && (
            <p className="truncate text-muted @md:hidden">{rule.comment}</p>
          )}
          <p className="font-mono text-[11px] text-muted wrap-anywhere @md:truncate">
            {rule.source || text.anywhere} → {rule.destination || text.anywhere}
          </p>
          {over !== undefined && (
            <p className="flex items-center gap-1 text-[11px] text-warning">
              <TriangleAlert size={11} aria-hidden="true" />
              {text.shadowed(format(over))}
            </p>
          )}
        </div>
        {rule.hits !== undefined && (
          <span
            title={text.hits}
            className="hidden shrink-0 text-muted tabular-nums @lg:inline"
          >
            {format(rule.hits, { notation: "compact" })}
          </span>
        )}
        <Switch
          label={text.enable(name)}
          checked={rule.enabled}
          onChange={onToggle}
        />
        <ActionMenu
          label={text.actionsOf(name)}
          actions={[
            { label: text.edit, icon: <Pencil size={14} />, onSelect: onEdit },
            { label: text.copy, icon: <Copy size={14} />, onSelect: onCopy },
            {
              label: text.remove,
              icon: <Trash2 size={14} />,
              tone: "danger",
              onSelect: onRemove,
            },
          ]}
        />
      </div>
    </Reorder.Item>
  );
}

/**
 * The rules of a firewall in the order they are read, incoming and outgoing
 * apart. Drag a row, or press the arrows on its handle, to change the order.
 */
export function FirewallRules({
  rules,
  sets = [],
  onChange,
}: {
  rules: readonly FirewallRule[];
  sets?: readonly AddressSet[];
  /** The whole list, after any change. */
  onChange: (rules: FirewallRule[]) => void;
}) {
  const id = useId();
  const { system, number } = useLocale();
  const text = system.firewall;
  const [direction, setDirection] = useState<FirewallDirection>("in");
  const [editing, setEditing] = useState({
    open: false,
    rule: newFirewallRule,
  });
  const [removing, setRemoving] = useState<{
    open: boolean;
    rule?: FirewallRule;
  }>({ open: false });
  const shown = rules.filter((rule) => rule.direction === direction);
  const shadowed = shadowedRules(shown, sets);

  /** Puts the shown rules back among the others, in their new order. */
  const reorder = (next: readonly FirewallRule[]) => {
    let i = 0;
    onChange(
      rules.map((rule) => (rule.direction === direction ? next[i++] : rule)),
    );
  };
  function move(from: number, by: number) {
    const to = from + by;
    if (to < 0 || to >= shown.length) return;
    const next = [...shown];
    next.splice(to, 0, ...next.splice(from, 1));
    reorder(next);
  }
  function save(rule: FirewallRule) {
    onChange(
      rule.id
        ? rules.map((item) => (item.id === rule.id ? rule : item))
        : [...rules, { ...rule, id: crypto.randomUUID() }],
    );
    setDirection(rule.direction);
    close();
  }
  const close = () => setEditing((old) => ({ ...old, open: false }));

  return (
    <section
      aria-labelledby={id}
      className="@container card-surface min-w-0 space-y-2 overflow-hidden bg-panel p-3 text-xs"
    >
      <header className="flex flex-wrap items-center gap-2">
        <h2 id={id} className="mr-1 px-1 text-[13px] font-semibold">
          {text.rules}
          <span className="ml-1.5 font-normal text-muted tabular-nums">
            {number(rules.length)}
          </span>
        </h2>
        <div className="w-56">
          <Segments
            label={text.direction}
            values={[text.incomingTab, text.outgoingTab]}
            value={direction === "in" ? text.incomingTab : text.outgoingTab}
            onChange={(value) =>
              setDirection(value === text.incomingTab ? "in" : "out")
            }
          />
        </div>
        <Button
          className="ml-auto"
          onClick={() =>
            setEditing({
              open: true,
              rule: { ...newFirewallRule, direction },
            })
          }
        >
          <Plus size={13} />
          {text.addRule}
        </Button>
      </header>
      <p className="px-1 text-muted">{text.order}</p>
      {!shown.length && (
        <p className="px-1 py-3 text-center text-muted">{text.noRules}</p>
      )}
      <Reorder.Group
        axis="y"
        values={shown}
        onReorder={reorder}
        className="space-y-1"
      >
        {shown.map((rule, i) => (
          <Row
            key={rule.id}
            rule={rule}
            number={i + 1}
            over={
              shadowed.has(rule.id)
                ? shown.indexOf(shadowed.get(rule.id)!) + 1
                : undefined
            }
            onToggle={(enabled) =>
              onChange(
                rules.map((item) =>
                  item.id === rule.id ? { ...item, enabled } : item,
                ),
              )
            }
            onMove={(by) => move(i, by)}
            onEdit={() => setEditing({ open: true, rule })}
            onCopy={() =>
              setEditing({
                open: true,
                rule: { ...rule, id: "", hits: undefined },
              })
            }
            onRemove={() => setRemoving({ open: true, rule })}
          />
        ))}
      </Reorder.Group>
      <Modal
        open={editing.open}
        title={editing.rule.id ? text.editRule : text.addRule}
        onClose={close}
      >
        {editing.open && (
          <FirewallRuleForm
            rule={editing.rule}
            sets={sets}
            onSave={save}
            onCancel={close}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={removing.open}
        title={text.removeTitle}
        confirm={text.remove}
        onConfirm={() =>
          onChange(rules.filter((item) => item.id !== removing.rule?.id))
        }
        onClose={() => setRemoving((old) => ({ ...old, open: false }))}
      >
        {removing.rule && (
          <p className="wrap-anywhere">
            {text.actions[removing.rule.action]}:{" "}
            {removing.rule.comment ||
              `${removing.rule.source || text.anywhere} → ${removing.rule.ports || text.anyPort}`}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
