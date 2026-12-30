import Link from "next/link";

import { auth } from "@/auth";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../_components/access-denied";
import { ConfirmActionForm } from "../_components/confirm-action-form";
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
import { activateUser, deactivateUser } from "./actions";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const readPermission = await getPermission("UserAccount", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view users." />
    );
  }

  const [createPermission, updatePermission] = await Promise.all([
    getPermission("UserAccount", "Create"),
    getPermission("UserAccount", "Update"),
  ]);
  const session = await auth();
  const currentUserId = Number(session?.user?.id);
  const users = await prisma.userAccount.findMany({
    where: readPermission.where ?? {},
    select: {
      user_id: true,
      username: true,
      is_active: true,
      role: { select: { role_name: true } },
      owner: { select: { full_name: true } },
      tenant: { select: { full_name: true } },
      agent: { select: { full_name: true } },
    },
    orderBy: { username: "asc" },
  });
  const hasActions = updatePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Users</h1>
          <p className={pageDescription}>
            Login accounts, their roles and their linked records.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/users/new" className={primaryLink}>
            New user
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {users.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No users yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Username
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Role
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Linked record
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Status
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {users.map((user) => {
                const linkedRecord = user.owner
                  ? `Owner · ${user.owner.full_name}`
                  : user.tenant
                    ? `Tenant · ${user.tenant.full_name}`
                    : user.agent
                      ? `Agent · ${user.agent.full_name}`
                      : "—";
                const isCurrentUser = user.user_id === currentUserId;

                return (
                  <tr key={user.user_id}>
                    <td
                      className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                    >
                      {user.username}
                      {isCurrentUser ? (
                        <span className="ml-2 text-xs font-normal text-zinc-500">
                          (you)
                        </span>
                      ) : null}
                    </td>
                    <td className={tableCell}>{user.role.role_name}</td>
                    <td className={tableCell}>{linkedRecord}</td>
                    <td className={tableCell}>
                      {user.is_active ? "Active" : "Inactive"}
                    </td>
                    {hasActions ? (
                      <td className={tableCell}>
                        <div className="flex flex-col items-start gap-2">
                          <Link
                            href={`/users/${user.user_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                          {!isCurrentUser ? (
                            user.is_active ? (
                              <ConfirmActionForm
                                action={deactivateUser.bind(
                                  null,
                                  user.user_id,
                                )}
                                confirmMessage={`Deactivate user "${user.username}"? They will be signed out and cannot sign in until reactivated.`}
                                label="Deactivate"
                                pendingLabel="Deactivating..."
                              />
                            ) : (
                              <ConfirmActionForm
                                action={activateUser.bind(
                                  null,
                                  user.user_id,
                                )}
                                confirmMessage={`Activate user "${user.username}"? They will be able to sign in again.`}
                                label="Activate"
                                pendingLabel="Activating..."
                              />
                            )
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
