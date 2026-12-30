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
import { deleteOwner } from "./actions";

export const dynamic = "force-dynamic";

export default async function OwnersPage() {
  const readPermission = await getPermission("Owner", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view owners." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Owner", "Create"),
      getPermission("Owner", "Update"),
      getPermission("Owner", "Delete"),
    ]);
  const owners = await prisma.owner.findMany({
    where: readPermission.where ?? {},
    orderBy: { owner_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Owners</h1>
          <p className={pageDescription}>
            People who own one or more properties.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/owners/new" className={primaryLink}>
            New owner
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {owners.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No owners yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Full name
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Phone
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Email
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Address
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {owners.map((owner) => (
                <tr key={owner.owner_id}>
                  <td
                    className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                  >
                    {owner.full_name}
                  </td>
                  <td className={tableCell}>{owner.phone}</td>
                  <td className={tableCell}>{owner.email ?? "—"}</td>
                  <td className={tableCell}>{owner.address ?? "—"}</td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/owners/${owner.owner_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteOwner.bind(null, owner.owner_id)}
                            confirmMessage={`Delete owner "${owner.full_name}"? This cannot be undone.`}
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
