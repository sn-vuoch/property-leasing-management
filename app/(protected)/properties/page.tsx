import Link from "next/link";

import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../_components/access-denied";
import { DeleteForm } from "../_components/delete-form";
import {
  card,
  pageDescription,
  pageShell,
  pageTitle,
  primaryLink,
  secondaryLink,
  table,
  tableCell,
  tableHead,
  tableHeaderCell,
} from "../_components/styles";
import { deleteProperty } from "./actions";

export const dynamic = "force-dynamic";

export default async function PropertiesPage() {
  const readPermission = await getPermission("Property", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view properties." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("Property", "Create"),
      getPermission("Property", "Update"),
      getPermission("Property", "Delete"),
    ]);
  const properties = await prisma.property.findMany({
    where: readPermission.where ?? {},
    select: {
      property_id: true,
      property_code: true,
      address: true,
      city: true,
      bedrooms: true,
      area_sqm: true,
      listed_rent: true,
      property_status: true,
      owner: { select: { full_name: true } },
      propertyType: { select: { type_name: true } },
    },
    orderBy: { property_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Properties</h1>
          <p className={pageDescription}>
            Rental properties and the owners and types they belong to.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/properties/new" className={primaryLink}>
            New property
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {properties.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No properties yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Code
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Owner
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Type
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Address
                </th>
                <th scope="col" className={tableHeaderCell}>
                  City
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Bedrooms
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Area (m²)
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Listed rent
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Status
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {properties.map((property) => (
                <tr key={property.property_id}>
                  <td
                    className={`${tableCell} font-medium whitespace-nowrap text-black dark:text-zinc-50`}
                  >
                    {property.property_code}
                  </td>
                  <td className={tableCell}>{property.owner.full_name}</td>
                  <td className={tableCell}>
                    {property.propertyType.type_name}
                  </td>
                  <td className={tableCell}>{property.address}</td>
                  <td className={tableCell}>{property.city}</td>
                  <td className={tableCell}>
                    {property.bedrooms ?? "—"}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {property.area_sqm === null
                      ? "—"
                      : property.area_sqm.toFixed(2)}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {property.listed_rent === null
                      ? "—"
                      : property.listed_rent.toFixed(2)}
                  </td>
                  <td className={tableCell}>
                    {property.property_status ?? "—"}
                  </td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/properties/${property.property_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deleteProperty.bind(
                              null,
                              property.property_id,
                            )}
                            confirmMessage={`Delete property "${property.property_code}"? This cannot be undone.`}
                          />
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
