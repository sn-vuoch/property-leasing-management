"use client";

import { useActionState, useState } from "react";

import type { FormAction, FormState } from "@/lib/form-state";

export type PermissionRow = {
  permission_id: number;
  resource: string | null;
  action: string | null;
  scope: string | null;
};

type PermissionFormProps = {
  action: FormAction;
  permissions: PermissionRow[];
  initialSelectedIds: number[];
  canEdit: boolean;
};

export function PermissionForm({
  action,
  permissions,
  initialSelectedIds,
  canEdit,
}: PermissionFormProps) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    action,
    null,
  );
  const [selected, setSelected] = useState(
    () => new Set<number>(initialSelectedIds),
  );
  const groups = new Map<string, PermissionRow[]>();

  for (const permission of permissions) {
    const resource = permission.resource ?? "Other";
    const group = groups.get(resource) ?? [];
    group.push(permission);
    groups.set(resource, group);
  }

  const groupedPermissions = [...groups.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  );

  function setChecked(id: number, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);

      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      {state?.formError ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.formError}
        </p>
      ) : null}

      {!canEdit ? (
        <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          You can view these grants but need RolePermission Update permission
          to change them.
        </p>
      ) : null}

      {groupedPermissions.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No permissions are defined.
        </p>
      ) : (
        groupedPermissions.map(([resource, items]) => (
          <fieldset key={resource}>
            <legend className="text-base font-semibold text-black dark:text-zinc-50">
              {resource}
            </legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {items.map((permission) => {
                const id = `permission-${permission.permission_id}`;
                const actionLabel = permission.action ?? "Unknown action";
                const scopeLabel = permission.scope
                  ? ` · ${permission.scope}`
                  : "";

                return (
                  <label
                    key={permission.permission_id}
                    htmlFor={id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                  >
                    <input
                      id={id}
                      type="checkbox"
                      name="permission_ids"
                      value={String(permission.permission_id)}
                      checked={selected.has(permission.permission_id)}
                      onChange={(event) =>
                        setChecked(
                          permission.permission_id,
                          event.target.checked,
                        )
                      }
                      disabled={isPending || !canEdit}
                      className="mt-0.5 size-4 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-700 dark:accent-zinc-100"
                    />
                    <span>
                      {actionLabel}
                      {scopeLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))
      )}

      <div className="pt-2">
        <button
          type="submit"
          disabled={isPending || !canEdit}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {isPending ? "Saving..." : "Save permissions"}
        </button>
      </div>
    </form>
  );
}
