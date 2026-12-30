import Link from "next/link";
import { notFound } from "next/navigation";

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
import { updateTenant } from "../../actions";
import { tenantFields } from "../../fields";

export const dynamic = "force-dynamic";

export default async function EditTenantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Tenant", "Read"),
    getPermission("Tenant", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit tenants." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const tenant = await prisma.tenant.findFirst({
    where: {
      AND: [
        { tenant_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!tenant) {
    notFound();
  }

  return (
    <main className={pageShell}>
      <Link href="/tenants" className={backLink}>
        ← Tenants
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit tenant</h1>
      <p className={pageDescription}>
        Update &quot;{tenant.full_name}&quot;.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateTenant.bind(null, id)}
          fields={tenantFields}
          initialValues={{
            full_name: tenant.full_name,
            national_id: tenant.national_id,
            phone: tenant.phone,
            email: tenant.email ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/tenants"
        />
      </section>
    </main>
  );
}
