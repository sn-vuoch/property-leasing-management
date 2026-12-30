import Link from "next/link";

import { formatDateOnly } from "@/lib/dates";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../_components/access-denied";
import { ConfirmActionForm } from "../_components/confirm-action-form";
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
import { activateLease, deleteLease } from "./actions";

export const dynamic = "force-dynamic";

export default async function LeasesPage() {
  const readPermission = await getPermission("Lease", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view leases." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Lease", "Create"),
      getPermission("Lease", "Update"),
      getPermission("Lease", "Delete"),
    ]);
  const leases = await prisma.lease.findMany({
    where: readPermission.where ?? {},
    select: {
      lease_id: true,
      start_date: true,
      end_date: true,
      rent_amount: true,
      deposit_amount: true,
      lease_status: true,
      property: { select: { property_code: true } },
      tenant: { select: { full_name: true } },
      agent: { select: { full_name: true } },
    },
    orderBy: { lease_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Leases</h1>
          <p className={pageDescription}>
            Rental agreements between a property, a tenant and an agent.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/leases/new" className={primaryLink}>
            New lease
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {leases.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No leases yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Property
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Tenant
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Agent
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Start
                </th>
                <th scope="col" className={tableHeaderCell}>
                  End
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Rent
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Deposit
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
              {leases.map((lease) => (
                <tr key={lease.lease_id}>
                  <td
                    className={`${tableCell} font-medium whitespace-nowrap text-black dark:text-zinc-50`}
                  >
                    {lease.property.property_code}
                  </td>
                  <td className={tableCell}>{lease.tenant.full_name}</td>
                  <td className={tableCell}>{lease.agent.full_name}</td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {formatDateOnly(lease.start_date)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {formatDateOnly(lease.end_date)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {lease.rent_amount === null
                      ? "—"
                      : lease.rent_amount.toFixed(2)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {lease.deposit_amount === null
                      ? "—"
                      : lease.deposit_amount.toFixed(2)}
                  </td>
                  <td className={tableCell}>
                    {lease.lease_status ?? "—"}
                  </td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/leases/${lease.lease_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {updatePermission.allowed &&
                        lease.lease_status === "Pending" ? (
                          <ConfirmActionForm
                            action={activateLease.bind(null, lease.lease_id)}
                            confirmMessage={`Activate the lease for ${lease.property.property_code}? It will no longer be Pending.`}
                            label="Activate"
                            pendingLabel="Activating..."
                          />
                        ) : null}
                        {updatePermission.allowed &&
                        lease.lease_status === "Active" ? (
                          <Link
                            href={`/leases/${lease.lease_id}/terminate`}
                            className={secondaryLink}
                          >
                            Terminate
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteLease.bind(null, lease.lease_id)}
                            confirmMessage={`Delete lease #${lease.lease_id} for ${lease.property.property_code}? This cannot be undone.`}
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
