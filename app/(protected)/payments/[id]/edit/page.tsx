import Link from "next/link";
import { notFound } from "next/navigation";

import { dateToInputValue, dateToMonthInputValue } from "@/lib/dates";
import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import { RecordForm } from "../../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../../_components/styles";
import { updatePayment } from "../../actions";
import { buildPaymentFields } from "../../fields";
import { loadPaymentFormOptions } from "../../form-options";

export const dynamic = "force-dynamic";

export default async function EditPaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Payment", "Read"),
    getPermission("Payment", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit payments." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const payment = await prisma.payment.findFirst({
    where: {
      AND: [
        { payment_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!payment) {
    notFound();
  }

  const options = await loadPaymentFormOptions(updatePermission);

  if (!options) {
    return (
      <AccessDenied message="You need permission to view leases to choose a lease for this payment." />
    );
  }

  if (
    !options.leases.some((lease) => lease.lease_id === payment.lease_id)
  ) {
    return (
      <AccessDenied message="You need permission to view the lease for this payment." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/payments" className={backLink}>
        ← Payments
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit payment</h1>
      <p className={pageDescription}>
        Update payment #{payment.payment_id}.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updatePayment.bind(null, id)}
          fields={buildPaymentFields(options)}
          initialValues={{
            lease_id: String(payment.lease_id),
            payment_date: dateToInputValue(payment.payment_date),
            amount: payment.amount?.toFixed(2) ?? "",
            rent_month: payment.rent_month
              ? dateToMonthInputValue(payment.rent_month)
              : "",
            payment_method: payment.payment_method ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/payments"
        />
      </section>
    </main>
  );
}
