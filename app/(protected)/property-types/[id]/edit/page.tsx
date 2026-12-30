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
import { updatePropertyType } from "../../actions";
import { propertyTypeFields } from "../../fields";

export const dynamic = "force-dynamic";

export default async function EditPropertyTypePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("PropertyType", "Read"),
    getPermission("PropertyType", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit property types." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const propertyType = await prisma.propertyType.findFirst({
    where: {
      AND: [
        { type_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!propertyType) {
    notFound();
  }

  return (
    <main className={pageShell}>
      <Link href="/property-types" className={backLink}>
        ← Property types
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit property type</h1>
      <p className={pageDescription}>
        Update &quot;{propertyType.type_name}&quot;.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updatePropertyType.bind(null, id)}
          fields={propertyTypeFields}
          initialValues={{
            type_name: propertyType.type_name,
            description: propertyType.description ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/property-types"
        />
      </section>
    </main>
  );
}
