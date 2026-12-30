import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDateOnly } from "@/lib/dates";
import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import {
  RecordForm,
  type RecordFormField,
} from "../../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
  secondaryLink,
} from "../../../_components/styles";
import { terminateLease } from "../../actions";

export const dynamic = "force-dynamic";

const terminationFields: RecordFormField[] = [
  {
    name: "termination_date",
    label: "Termination date",
    type: "date",
    required: true,
  },
];

export default async function TerminateLeasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Lease", "Read"),
    getPermission("Lease", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to terminate leases." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const lease = await prisma.lease.findFirst({
    where: {
      AND: [
        { lease_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
    select: {
      lease_id: true,
      start_date: true,
      end_date: true,
      lease_status: true,
      property: { select: { property_code: true } },
      tenant: { select: { full_name: true } },
    },
  });

  if (!lease) {
    notFound();
  }

  if (lease.lease_status !== "Active") {
    return (
      <main className={pageShell}>
        <Link href="/leases" className={backLink}>
          ← Leases
        </Link>
        <h1 className={`mt-3 ${pageTitle}`}>Terminate lease</h1>
        <p className={pageDescription}>
          Only an active lease can be terminated.
        </p>
        <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            Lease is not active
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Lease #{lease.lease_id} currently has the status{" "}
            {lease.lease_status ?? "not set"} and cannot be terminated.
          </p>
          <Link href="/leases" className={`mt-6 ${secondaryLink}`}>
            Back to leases
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/leases" className={backLink}>
        ← Leases
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Terminate lease</h1>
      <p className={pageDescription}>
        Lease #{lease.lease_id} for {lease.property.property_code} with{" "}
        {lease.tenant.full_name}.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-zinc-500">Start date</dt>
          <dd className="text-zinc-900 dark:text-zinc-100">
            {formatDateOnly(lease.start_date)}
          </dd>
          <dt className="text-zinc-500">Current end date</dt>
          <dd className="text-zinc-900 dark:text-zinc-100">
            {formatDateOnly(lease.end_date)}
          </dd>
        </dl>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Choose a date strictly after the start date and no later than the
          current end date. Terminating changes the status to Terminated and
          replaces the end date.
        </p>
        <div className="mt-6">
          <RecordForm
            action={terminateLease.bind(null, id)}
            fields={terminationFields}
            submitLabel="Terminate lease"
            cancelHref="/leases"
          />
        </div>
      </section>
    </main>
  );
}
