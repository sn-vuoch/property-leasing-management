import Link from "next/link";
import { notFound } from "next/navigation";

import { dateToInputValue } from "@/lib/dates";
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
import { updateLease } from "../../actions";
import { buildLeaseFields } from "../../fields";
import { loadLeaseFormOptions } from "../../form-options";

export const dynamic = "force-dynamic";

export default async function EditLeasePage({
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
      <AccessDenied message="You do not have permission to edit leases." />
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
  });

  if (!lease) {
    notFound();
  }

  const options = await loadLeaseFormOptions(updatePermission);

  if (!options) {
    return (
      <AccessDenied message="You need permission to view the properties, tenants and agents required for this lease." />
    );
  }

  const propertyIsAvailable = options.properties.some(
    (property) => property.property_id === lease.property_id,
  );
  const tenantIsAvailable =
    options.fixedTenantId !== null
      ? lease.tenant_id === options.fixedTenantId
      : options.tenants.some((tenant) => tenant.tenant_id === lease.tenant_id);
  const agentIsAvailable =
    options.fixedAgentId !== null
      ? lease.agent_id === options.fixedAgentId
      : options.agents.some((agent) => agent.agent_id === lease.agent_id);

  if (!propertyIsAvailable || !tenantIsAvailable || !agentIsAvailable) {
    return (
      <AccessDenied message="You need permission to view the current property, tenant and agent for this lease." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/leases" className={backLink}>
        ← Leases
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit lease</h1>
      <p className={pageDescription}>
        Update the terms for lease #{lease.lease_id}.
      </p>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        Current status:{" "}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {lease.lease_status ?? "—"}
        </span>
        . Use Activate on the leases list for a pending lease, or Terminate for
        an active lease. Status is not edited here.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateLease.bind(null, id)}
          fields={buildLeaseFields(options)}
          initialValues={{
            property_id: String(lease.property_id),
            tenant_id: String(lease.tenant_id),
            agent_id: String(lease.agent_id),
            start_date: dateToInputValue(lease.start_date),
            end_date: dateToInputValue(lease.end_date),
            rent_amount: lease.rent_amount?.toFixed(2) ?? "",
            deposit_amount: lease.deposit_amount?.toFixed(2) ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/leases"
        />
      </section>
    </main>
  );
}
