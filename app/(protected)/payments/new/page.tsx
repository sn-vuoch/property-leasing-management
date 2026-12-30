import Link from "next/link";

import { getPermission } from "@/lib/permissions";

import { AccessDenied } from "../../_components/access-denied";
import { RecordForm } from "../../_components/record-form";
import {
  SetupNotice,
  type SetupNoticeItem,
} from "../../_components/setup-notice";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../_components/styles";
import { createPayment } from "../actions";
import { buildPaymentFields } from "../fields";
import { loadPaymentFormOptions } from "../form-options";

export const dynamic = "force-dynamic";

export default async function NewPaymentPage() {
  const permission = await getPermission("Payment", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create payments." />
    );
  }

  const options = await loadPaymentFormOptions(permission);

  if (!options) {
    return (
      <AccessDenied message="You need permission to view leases to choose a lease for this payment." />
    );
  }

  if (options.leases.length === 0) {
    const leaseCreate = await getPermission("Lease", "Create");
    const items: SetupNoticeItem[] = [
      {
        message: "No lease is available to select.",
        ...(leaseCreate.allowed
          ? { actionHref: "/leases/new", actionLabel: "New lease" }
          : {}),
      },
    ];

    return (
      <SetupNotice
        title="New payment"
        description="A payment must be recorded against a lease."
        backHref="/payments"
        backLabel="Payments"
        items={items}
      />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/payments" className={backLink}>
        ← Payments
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New payment</h1>
      <p className={pageDescription}>
        Record a full or partial rent payment against a lease.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createPayment}
          fields={buildPaymentFields(options)}
          submitLabel="Create payment"
          cancelHref="/payments"
        />
      </section>
    </main>
  );
}
