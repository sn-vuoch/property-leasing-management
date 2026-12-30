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
import { updateProperty } from "../../actions";
import { buildPropertyFields } from "../../fields";
import { loadPropertyFormOptions } from "../../form-options";

export const dynamic = "force-dynamic";

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Property", "Read"),
    getPermission("Property", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit properties." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const property = await prisma.property.findFirst({
    where: {
      AND: [
        { property_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!property) {
    notFound();
  }

  const options = await loadPropertyFormOptions();

  if (!options) {
    return (
      <AccessDenied message="You need permission to view owners and property types to edit a property." />
    );
  }

  const owners =
    updatePermission.scope === "Own"
      ? options.owners.filter(
          (owner) => owner.owner_id === updatePermission.ownerId,
        )
      : options.owners;
  const ownerIsAvailable = owners.some(
    (owner) => owner.owner_id === property.owner_id,
  );
  const typeIsAvailable = options.propertyTypes.some(
    (propertyType) => propertyType.type_id === property.type_id,
  );

  if (!ownerIsAvailable || !typeIsAvailable) {
    return (
      <AccessDenied message="You need permission to view the current owner and property type for this property." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/properties" className={backLink}>
        ← Properties
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit property</h1>
      <p className={pageDescription}>
        Update &quot;{property.property_code}&quot;.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateProperty.bind(null, id)}
          fields={buildPropertyFields({
            owners,
            propertyTypes: options.propertyTypes,
          })}
          initialValues={{
            property_code: property.property_code,
            owner_id: String(property.owner_id),
            type_id: String(property.type_id),
            address: property.address,
            city: property.city,
            bedrooms: property.bedrooms?.toString() ?? "",
            area_sqm: property.area_sqm?.toFixed(2) ?? "",
            listed_rent: property.listed_rent?.toFixed(2) ?? "",
            property_status: property.property_status ?? "",
          }}
          submitLabel="Save changes"
          cancelHref="/properties"
        />
      </section>
    </main>
  );
}
