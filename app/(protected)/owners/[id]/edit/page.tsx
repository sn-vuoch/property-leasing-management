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
import { updateOwner } from "../../actions";
import { ownerFields } from "../../fields";

export const dynamic = "force-dynamic";

export default async function EditOwnerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Owner", "Read"),
    getPermission("Owner", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit owners." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const owner = await prisma.owner.findFirst({
    where: {
      AND: [
        { owner_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!owner) {
    notFound();
  }

  return (
    <main className={pageShell}>
      <Link href="/owners" className={backLink}>
        ← Owners
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit owner</h1>
      <p className={pageDescription}>Update &quot;{owner.full_name}&quot;.</p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateOwner.bind(null, id)}
          fields={ownerFields}
          initialValues={{
            full_name: owner.full_name,
            phone: owner.phone,
            email: owner.email ?? "",
            address: owner.address ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/owners"
        />
      </section>
    </main>
  );
}
