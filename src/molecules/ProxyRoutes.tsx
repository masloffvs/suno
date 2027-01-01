import { useState } from "react";
import { Lock, LockOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Switch } from "../atoms/Switch";
import { useRowTasks, useWide } from "../hooks/use-access-rows";
import { useLocale } from "../i18n";
import { ActionMenu } from "./ActionMenu";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
import { DataTable, type Column } from "./DataTable";
import { HealthStatus } from "./HealthStatus";
import { ListPanel } from "./ListPanel";
import { Modal } from "./Modal";
import type { ProxyRoute } from "./reverse-proxy";
import { newRoute, RouteForm } from "./RouteForm";

/** The routes of a reverse proxy: what comes in and where it goes. */
export function ProxyRoutes({
  routes,
  upstreams,
  onSave,
  onToggle,
  onDelete,
}: {
  routes: readonly ProxyRoute[];
  upstreams?: readonly string[];
  /** A new route has an empty id. Update `routes` yourself. */
  onSave?: (route: ProxyRoute) => unknown;
  onToggle?: (id: string, enabled: boolean) => unknown;
  onDelete?: (id: string) => unknown;
}) {
  const { system } = useLocale();
  const text = system.reverseProxy;
  const tasks = useRowTasks(routes.map((route) => route.id));
  const wide = useWide(tasks.region, 640);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ open: boolean; route: ProxyRoute }>({
    open: false,
    route: newRoute,
  });
  const [deleting, setDeleting] = useState<{
    open: boolean;
    route?: ProxyRoute;
  }>({ open: false });
  const needle = search.trim().toLowerCase();
  const found = routes.filter((route) =>
    `${route.host}${route.path} ${route.upstream}`
      .toLowerCase()
      .includes(needle),
  );
  const nameOf = (route: ProxyRoute) => route.host + route.path;

  const target = (route: ProxyRoute) => (
    <span className="block truncate font-mono text-muted">
      → {route.upstream}
    </span>
  );
  const columns: Column<ProxyRoute>[] = [
    {
      id: "route",
      title: text.route,
      sortBy: nameOf,
      cell: (route) => {
        const Icon = route.tls ? Lock : LockOpen;
        return (
          <div className={`min-w-0 py-1 ${route.enabled ? "" : "opacity-50"}`}>
            <span className="flex items-center gap-1.5">
              <Icon
                size={12}
                role="img"
                aria-label={route.tls ? text.secure : text.insecure}
                className={`shrink-0 ${route.tls ? "text-success" : "text-warning"}`}
              />
              <span className="truncate font-medium" title={nameOf(route)}>
                {route.host}
                {wide && <span className="text-muted">{route.path}</span>}
              </span>
            </span>
            {/* Narrow: the path gets a line, or it is the first thing cut. */}
            {!wide && (
              <>
                <span className="block truncate text-muted">{route.path}</span>
                {target(route)}
              </>
            )}
          </div>
        );
      },
    },
  ];
  if (wide)
    columns.push({
      id: "upstream",
      title: text.upstream,
      sortBy: (route) => route.upstream,
      cell: target,
    });
  columns.push({
    id: "state",
    title: wide ? text.state : "",
    width: wide ? 120 : 40,
    sortBy: wide ? (route) => route.state : undefined,
    cell: (route) => (
      <HealthStatus
        compact={!wide}
        state={route.enabled ? (route.state ?? "unknown") : "unknown"}
        label={route.enabled ? undefined : text.off}
      />
    ),
  });
  if (onToggle)
    columns.push({
      id: "enabled",
      title: "",
      width: wide ? 60 : 52,
      cell: (route) => (
        <Switch
          label={text.enable(nameOf(route))}
          checked={route.enabled}
          onChange={(on) =>
            tasks.run(route.id, text.toggleFailed(nameOf(route)), () =>
              onToggle(route.id, on),
            )
          }
        />
      ),
    });
  if (onSave || onDelete)
    columns.push({
      id: "actions",
      title: "",
      width: wide ? 56 : 44,
      align: "end",
      cell: (route) => (
        <ActionMenu
          label={text.actions(nameOf(route))}
          actions={[
            ...(onSave
              ? [
                  {
                    label: text.edit,
                    icon: <Pencil size={14} />,
                    onSelect: () => setEditing({ open: true, route }),
                  },
                ]
              : []),
            ...(onDelete
              ? [
                  {
                    label: text.remove,
                    icon: <Trash2 size={14} />,
                    tone: "danger" as const,
                    onSelect: () => setDeleting({ open: true, route }),
                  },
                ]
              : []),
          ]}
        />
      ),
    });

  const close = () => setEditing((old) => ({ ...old, open: false }));

  return (
    <>
      <ListPanel
        title={text.routes}
        count={routes.length}
        search={{ value: search, onChange: setSearch, label: text.search }}
        actions={
          onSave
            ? [
                {
                  label: text.addRoute,
                  icon: <Plus size={13} />,
                  primary: true,
                  onSelect: () =>
                    setEditing({ open: true, route: { ...newRoute } }),
                },
              ]
            : []
        }
        fluid
      >
        <div ref={tasks.region} tabIndex={-1} className="min-w-0">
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
          <DataTable
            label={text.routes}
            items={found}
            itemKey={(route) => route.id}
            columns={columns}
            rowBusy={(route) => tasks.busy.has(route.id)}
            empty={routes.length ? undefined : text.noRoutes}
          />
        </div>
      </ListPanel>
      <Modal
        open={editing.open}
        title={editing.route.id ? text.editRoute : text.addRoute}
        onClose={close}
      >
        {/* Mounted anew each time, so nothing is left from the last one. */}
        {editing.open && (
          <RouteForm
            route={editing.route}
            routes={routes}
            upstreams={upstreams}
            onCancel={close}
            onSave={async (route) => {
              await onSave!(route);
              close();
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={deleting.open}
        title={text.removeTitle}
        confirm={text.remove}
        onConfirm={() => {
          const route = deleting.route!;
          tasks.run(
            route.id,
            text.removeFailed(nameOf(route)),
            () => onDelete!(route.id),
            true,
          );
        }}
        onClose={() => setDeleting((old) => ({ ...old, open: false }))}
      >
        {deleting.route && (
          <p className="wrap-anywhere">
            {text.removeText(nameOf(deleting.route))}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
