import { useEffect, useId, useRef, useState } from "react";
import { Trash2, UserPlus, Users } from "lucide-react";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { DialogActions } from "../atoms/DialogActions";
import { Input } from "../atoms/Input";
import { Select } from "../atoms/Select";
import { reasonOf, useRowTasks, useWide } from "../hooks/use-access-rows";
import { useLocale } from "../i18n";
import { ActionMenu } from "./ActionMenu";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import { DataTable, type Column } from "./DataTable";
import { EmptyState } from "./EmptyState";
import { Field } from "./Field";
import { ListPanel } from "./ListPanel";
import { Modal } from "./Modal";

export type Member = {
  id: string;
  email: string;
  name?: string;
  /** The `value` of one of the roles. */
  role: string;
  /** Invited and has not joined yet. */
  pending?: boolean;
};

export type MemberRole = { value: string; label: string };

const closedForm = {
  open: false,
  email: "",
  role: "",
  problem: "" as "" | "email" | "already",
  failed: "",
};

/**
 * The people of a project: their roles, invitations by email and removal.
 * The only owner who has joined can be neither removed nor given another role.
 * That guards the screen only; the server has to refuse it as well. Update
 * `members` yourself before a returned promise resolves.
 */
export function Members({
  members,
  roles,
  ownerRole = "owner",
  onInvite,
  onRoleChange,
  onRemove,
  title,
}: {
  members: readonly Member[];
  /**
   * From the most powerful to the least; an invitation starts with the last.
   * By default owner, admin, member and viewer.
   */
  roles?: readonly MemberRole[];
  /** The role of which at least one person has to stay. */
  ownerRole?: string;
  onInvite?: (email: string, role: string) => unknown;
  onRoleChange?: (id: string, role: string) => unknown;
  /** Also withdraws an invitation. */
  onRemove?: (id: string) => unknown;
  /** Instead of "Members". */
  title?: string;
}) {
  const { system } = useLocale();
  const text = system.members;
  const options: readonly MemberRole[] =
    roles ??
    (["owner", "admin", "member", "viewer"] as const).map((value) => ({
      value,
      label: text.roles[value],
    }));
  const roleName = (value: string) =>
    options.find((role) => role.value === value)?.label ?? value;

  const tasks = useRowTasks(members.map((member) => member.id));
  const wide = useWide(tasks.region, 480);
  const lockNote = useId();

  // An owner whose change is under way may be about to stop being one.
  const owners = members.filter(
    (m) => m.role === ownerRole && !m.pending && !tasks.busy.has(m.id),
  );
  const locked = (member: Member) =>
    owners.length === 1 && owners[0]!.id === member.id;

  const [form, setForm] = useState(closedForm);
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<{ open: boolean; member?: Member }>({
    open: false,
  });
  const emailField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (form.open) emailField.current?.focus();
  }, [form.open]);

  const fresh = () => ({
    ...closedForm,
    open: true,
    role: options[options.length - 1]?.value ?? "",
  });
  const closeForm = () => setForm((old) => ({ ...old, open: false }));

  async function invite() {
    if (inviting || !onInvite) return;
    const email = form.email.trim();
    const known = members.some(
      (m) => m.email.toLowerCase() === email.toLowerCase(),
    );
    const problem = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? "email"
      : known
        ? "already"
        : "";
    if (problem) {
      setForm({ ...form, problem, failed: "" });
      emailField.current?.focus();
      return;
    }
    setForm({ ...form, problem, failed: "" });
    setInviting(true);
    try {
      await onInvite(email, form.role);
      setForm((old) => ({ ...old, open: false }));
    } catch (reason) {
      setForm((old) => ({
        ...old,
        open: true,
        failed: reasonOf(reason) || text.inviteFailed,
      }));
    } finally {
      setInviting(false);
    }
  }

  function changeRole(member: Member, role: string) {
    if (tasks.busy.has(member.id) || locked(member)) return;
    tasks.run(member.id, text.roleFailed(member.name || member.email), () =>
      onRoleChange!(member.id, role),
    );
  }

  const roleControl = (member: Member) => {
    if (!onRoleChange)
      return <span className="block truncate">{roleName(member.role)}</span>;
    const only = locked(member);
    return (
      <Select
        aria-label={text.roleOf(member.name || member.email)}
        aria-describedby={only ? lockNote : undefined}
        // Not disabled while waiting: the focus would be lost.
        aria-busy={tasks.busy.has(member.id) || undefined}
        disabled={only}
        value={member.role}
        className="w-full max-w-44 disabled:opacity-60"
        onChange={(event) => changeRole(member, event.target.value)}
      >
        {!options.some((role) => role.value === member.role) && (
          <option value={member.role}>{member.role}</option>
        )}
        {options.map((role) => (
          <option key={role.value} value={role.value}>
            {role.label}
          </option>
        ))}
      </Select>
    );
  };

  const columns: Column<Member>[] = [
    {
      id: "person",
      title: text.person,
      sortBy: (member) => member.name || member.email,
      cell: (member) => (
        <div className="min-w-0 py-1">
          <div className="flex items-center gap-1.5">
            <span
              className="truncate font-medium"
              title={member.name || member.email}
            >
              {member.name || member.email}
            </span>
            {member.pending && <Badge active={false}>{text.invited}</Badge>}
          </div>
          {member.name && (
            <span className="block truncate text-muted" title={member.email}>
              {member.email}
            </span>
          )}
          {/* Narrow: the role moves under the name. */}
          {!wide && <div className="mt-1">{roleControl(member)}</div>}
        </div>
      ),
    },
  ];
  if (wide)
    columns.push({
      id: "role",
      title: text.role,
      width: 190,
      // By power, not by the alphabet of the translation.
      sortBy: (member) =>
        options.findIndex((role) => role.value === member.role),
      cell: roleControl,
    });
  if (onRemove)
    columns.push({
      id: "actions",
      title: "",
      width: 56,
      align: "end",
      cell: (member) => (
        <ActionMenu
          label={text.actions(member.name || member.email)}
          actions={[
            {
              label: member.pending ? text.withdraw : text.remove,
              icon: <Trash2 size={14} />,
              tone: "danger",
              disabled: locked(member) || tasks.busy.has(member.id),
              onSelect: () => setRemoving({ open: true, member }),
            },
          ]}
        />
      ),
    });

  const target = removing.member;

  return (
    <>
      <ListPanel
        title={title ?? text.title}
        count={members.length}
        actions={
          onInvite
            ? [
                {
                  label: text.invite,
                  icon: <UserPlus size={13} />,
                  primary: true,
                  onSelect: () =>
                    setForm(inviting ? { ...form, open: true } : fresh()),
                },
              ]
            : []
        }
        footer={
          owners.length === 1 &&
          (onRoleChange || onRemove) && (
            <p id={lockNote} className="text-muted">
              {text.lastOwner(roleName(ownerRole))}
            </p>
          )
        }
      >
        <div ref={tasks.region} tabIndex={-1} className="min-w-0 rounded-[14px]">
          {tasks.failure && (
            <div className="px-3 pb-2">
              <Alert
                tone="danger"
                title={tasks.failure.title}
                onClose={tasks.dismiss}
              >
                {tasks.failure.reason}
              </Alert>
            </div>
          )}
          {members.length ? (
            <DataTable
              label={title ?? text.title}
              items={members}
              itemKey={(member) => member.id}
              columns={columns}
              rowBusy={(member) => tasks.busy.has(member.id)}
            />
          ) : (
            <EmptyState size="compact" title={text.empty} icon={<Users />} />
          )}
        </div>
      </ListPanel>

      <Modal open={form.open} title={text.inviteTitle} onClose={closeForm}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            invite();
          }}
        >
          <div className="space-y-3 px-3">
            <Field
              label={text.email}
              error={
                form.problem === "email"
                  ? text.badEmail
                  : form.problem === "already"
                    ? text.already
                    : ""
              }
              required
            >
              {(control) => (
                <Input
                  {...control}
                  ref={emailField}
                  type="email"
                  autoComplete="off"
                  value={form.email}
                  readOnly={inviting}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      email: event.target.value,
                      problem: "",
                    })
                  }
                />
              )}
            </Field>
            <Field label={text.role}>
              {(control) => (
                <Select
                  {...control}
                  className="w-full"
                  value={form.role}
                  onChange={(event) =>
                    setForm({ ...form, role: event.target.value })
                  }
                >
                  {options.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {form.failed && <Alert tone="danger">{form.failed}</Alert>}
          </div>
          <DialogActions>
            <Button tone="secondary" disabled={inviting} onClick={closeForm}>
              {system.settings.cancel}
            </Button>
            <Button type="submit" aria-disabled={inviting || undefined}>
              {inviting ? text.sending : text.send}
            </Button>
          </DialogActions>
        </form>
      </Modal>

      <ConfirmDialog
        open={removing.open}
        title={target?.pending ? text.withdrawTitle : text.removeTitle}
        confirm={target?.pending ? text.withdraw : text.remove}
        onConfirm={() => {
          // Things may have changed while the question was on the screen.
          if (!target || locked(target) || tasks.busy.has(target.id)) return;
          tasks.run(
            target.id,
            text.removeFailed(target.name || target.email),
            () => onRemove!(target.id),
            true,
          );
        }}
        onClose={() => setRemoving((old) => ({ ...old, open: false }))}
      >
        {target && (
          <p className="wrap-anywhere">
            {target.pending
              ? text.withdrawText(target.email)
              : text.removeText(target.name || target.email)}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
