import Link from "next/link";

import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../_components/access-denied";
import { DeleteForm } from "../_components/delete-form";
import {
  card,
  pageDescription,
  pageShell,
  pageTitle,
  primaryLink,
  secondaryLink,
  table,
  tableCell,
  tableHead,
  tableHeaderCell,
} from "../_components/styles";
import { deleteRole } from "./actions";

export const dynamic = "force-dynamic";

export default async function RolesPage() {
  const readPermission = await getPermission("Role", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view roles." />
    );
  }

  const [
    createPermission,
    updatePermission,
    deletePermission,
    rolePermissionRead,
    permissionRead,
  ] = await Promise.all([
    getPermission("Role", "Create"),
    getPermission("Role", "Update"),
    getPermission("Role", "Delete"),
    getPermission("RolePermission", "Read"),
    getPermission("Permission", "Read"),
  ]);
  const canViewPermissions =
    rolePermissionRead.allowed && permissionRead.allowed;
  const roles = await prisma.role.findMany({
    where: readPermission.where ?? {},
    select: {
      role_id: true,
      role_name: true,
      _count: {
        select: { userAccounts: true, rolePermissions: true },
      },
    },
    orderBy: [{ role_name: "asc" }, { role_id: "asc" }],
  });
  const hasActions =
    updatePermission.allowed || deletePermission.allowed || canViewPermissions;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Roles</h1>
          <p className={pageDescription}>
            Roles group permissions and can be assigned to user accounts.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/roles/new" className={primaryLink}>
            New role
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {roles.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No roles yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Role
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Users
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Permission grants
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {roles.map((role) => (
                <tr key={role.role_id}>
                  <td
                    className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                  >
                    {role.role_name}
                  </td>
                  <td className={tableCell}>{role._count.userAccounts}</td>
                  <td className={tableCell}>{role._count.rolePermissions}</td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/roles/${role.role_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {canViewPermissions ? (
                          <Link
                            href={`/roles/${role.role_id}/permissions`}
                            className={secondaryLink}
                          >
                            Permissions
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteRole.bind(null, role.role_id)}
                            confirmMessage={`Delete role "${role.role_name}"? This cannot be undone.`}
                          />
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
