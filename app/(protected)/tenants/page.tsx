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
import { deleteTenant } from "./actions";

export const dynamic = "force-dynamic";

export default async function TenantsPage() {
  const readPermission = await getPermission("Tenant", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view tenants." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Tenant", "Create"),
      getPermission("Tenant", "Update"),
      getPermission("Tenant", "Delete"),
    ]);
  const tenants = await prisma.tenant.findMany({
    where: readPermission.where ?? {},
    orderBy: { tenant_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Tenants</h1>
          <p className={pageDescription}>
            People who rent or have rented properties.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/tenants/new" className={primaryLink}>
            New tenant
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {tenants.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No tenants yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Full name
                </th>
                <th scope="col" className={tableHeaderCell}>
                  National ID
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Phone
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Email
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tenants.map((tenant) => (
                <tr key={tenant.tenant_id}>
                  <td
                    className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                  >
                    {tenant.full_name}
                  </td>
                  <td className={tableCell}>{tenant.national_id}</td>
                  <td className={tableCell}>{tenant.phone}</td>
                  <td className={tableCell}>{tenant.email ?? "—"}</td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/tenants/${tenant.tenant_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteTenant.bind(null, tenant.tenant_id)}
                            confirmMessage={`Delete tenant "${tenant.full_name}"? This cannot be undone.`}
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
