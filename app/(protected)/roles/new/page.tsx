import Link from "next/link";

import { getPermission } from "@/lib/permissions";

import { AccessDenied } from "../../_components/access-denied";
import {
  RecordForm,
  type RecordFormField,
} from "../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../_components/styles";
import { createRole } from "../actions";

export const dynamic = "force-dynamic";

const roleFields: RecordFormField[] = [
  {
    name: "role_name",
    label: "Role name",
    type: "text",
    required: true,
    maxLength: 30,
  },
];

export default async function NewRolePage() {
  const permission = await getPermission("Role", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create roles." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/roles" className={backLink}>
        ← Roles
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New role</h1>
      <p className={pageDescription}>
        Create a role first, then configure its permissions.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createRole}
          fields={roleFields}
          submitLabel="Create role"
          cancelHref="/roles"
        />
      </section>
    </main>
  );
}
