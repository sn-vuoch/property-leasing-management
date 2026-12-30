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
import { createOwner } from "../actions";
import { ownerFields } from "../fields";

export const dynamic = "force-dynamic";

export default async function NewOwnerPage() {
  const permission = await getPermission("Owner", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create owners." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/owners" className={backLink}>
        ← Owners
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New owner</h1>
      <p className={pageDescription}>
        Add a person who owns or will own properties.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createOwner}
          fields={ownerFields}
          submitLabel="Create owner"
          cancelHref="/owners"
        />
      </section>
    </main>
  );
}
