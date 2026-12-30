import Link from "next/link";

import { getPermission } from "@/lib/permissions";

import { AccessDenied } from "../../_components/access-denied";
import { RecordForm } from "../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../_components/styles";
import { createTenant } from "../actions";
import { tenantFields } from "../fields";

export const dynamic = "force-dynamic";

export default async function NewTenantPage() {
  const permission = await getPermission("Tenant", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create tenants." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/tenants" className={backLink}>
        ← Tenants
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New tenant</h1>
      <p className={pageDescription}>
        Add a person who rents or will rent a property.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createTenant}
          fields={tenantFields}
          submitLabel="Create tenant"
          cancelHref="/tenants"
        />
      </section>
    </main>
  );
}
