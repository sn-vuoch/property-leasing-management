import Link from "next/link";

import { formatDateOnly, formatMonthYear } from "@/lib/dates";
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
import { deletePayment } from "./actions";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const readPermission = await getPermission("Payment", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view payments." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Payment", "Create"),
      getPermission("Payment", "Update"),
      getPermission("Payment", "Delete"),
    ]);
  const payments = await prisma.payment.findMany({
    where: readPermission.where ?? {},
    select: {
      payment_id: true,
      payment_date: true,
      amount: true,
      rent_month: true,
      payment_method: true,
      lease: {
        select: {
          lease_id: true,
          property: { select: { property_code: true } },
          tenant: { select: { full_name: true } },
        },
      },
    },
    orderBy: [{ payment_date: "desc" }, { payment_id: "desc" }],
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Payments</h1>
          <p className={pageDescription}>
            Rent payments recorded against leases. Partial payments are
            allowed.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/payments/new" className={primaryLink}>
            New payment
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {payments.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No payments yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Lease
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Payment date
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Rent month
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Amount
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Method
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {payments.map((payment) => (
                <tr key={payment.payment_id}>
                  <td className={tableCell}>
                    <span className="font-medium whitespace-nowrap text-black dark:text-zinc-50">
                      #{payment.lease.lease_id} ·{" "}
                      {payment.lease.property.property_code}
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500">
                      {payment.lease.tenant.full_name}
                    </span>
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {formatDateOnly(payment.payment_date)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {payment.rent_month === null
                      ? "—"
                      : formatMonthYear(payment.rent_month)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {payment.amount === null
                      ? "—"
                      : payment.amount.toFixed(2)}
                  </td>
                  <td className={tableCell}>
                    {payment.payment_method ?? "—"}
                  </td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/payments/${payment.payment_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deletePayment.bind(
                              null,
                              payment.payment_id,
                            )}
                            confirmMessage={`Delete this payment for lease #${payment.lease.lease_id}? This cannot be undone.`}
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
