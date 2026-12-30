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
import { createLease } from "../actions";
import { buildLeaseFields } from "../fields";
import { loadLeaseFormOptions } from "../form-options";

export const dynamic = "force-dynamic";

export default async function NewLeasePage() {
  const permission = await getPermission("Lease", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create leases." />
    );
  }

  const options = await loadLeaseFormOptions(permission);

  if (!options) {
    return (
      <AccessDenied message="You need permission to view the properties, tenants and agents required for this lease." />
    );
  }

  const [propertyCreate, tenantCreate, agentCreate] = await Promise.all([
    getPermission("Property", "Create"),
    getPermission("Tenant", "Create"),
    getPermission("Agent", "Create"),
  ]);
  const missingItems: SetupNoticeItem[] = [];

  if (options.properties.length === 0) {
    missingItems.push({
      message: "No property is available to select.",
      ...(propertyCreate.allowed
        ? { actionHref: "/properties/new", actionLabel: "New property" }
        : {}),
    });
  }

  if (options.fixedTenantId === null && options.tenants.length === 0) {
    missingItems.push({
      message: "No tenant is available to select.",
      ...(tenantCreate.allowed
        ? { actionHref: "/tenants/new", actionLabel: "New tenant" }
        : {}),
    });
  }

  if (options.fixedAgentId === null && options.agents.length === 0) {
    missingItems.push({
      message: "No agent is available to select.",
      ...(agentCreate.allowed
        ? { actionHref: "/agents/new", actionLabel: "New agent" }
        : {}),
    });
  }

  if (missingItems.length > 0) {
    return (
      <SetupNotice
        title="New lease"
        description="A lease needs a property, a tenant and an agent."
        backHref="/leases"
        backLabel="Leases"
        items={missingItems}
      />
    );
  }

  const fixedValues: Record<string, string> = {};

  if (options.fixedTenantId !== null) {
    fixedValues.tenant_id = String(options.fixedTenantId);
  }

  if (options.fixedAgentId !== null) {
    fixedValues.agent_id = String(options.fixedAgentId);
  }

  return (
    <main className={pageShell}>
      <Link href="/leases" className={backLink}>
        ← Leases
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New lease</h1>
      <p className={pageDescription}>
        New leases start as Pending. Activate the lease from the leases list
        when it is ready.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createLease}
          fields={buildLeaseFields(options)}
          initialValues={fixedValues}
          submitLabel="Create lease"
          cancelHref="/leases"
        />
      </section>
    </main>
  );
}
