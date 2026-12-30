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
import { deletePropertyType } from "./actions";

export const dynamic = "force-dynamic";

export default async function PropertyTypesPage() {
  const readPermission = await getPermission("PropertyType", "Read");

  if (!readPermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to view property types." />
    );
  }

  const [createPermission, updatePermission, deletePermission] =
    await Promise.all([
      getPermission("PropertyType", "Create"),
      getPermission("PropertyType", "Update"),
      getPermission("PropertyType", "Delete"),
    ]);
  const propertyTypes = await prisma.propertyType.findMany({
    where: readPermission.where ?? {},
    orderBy: { type_id: "asc" },
  });
  const hasActions = updatePermission.allowed || deletePermission.allowed;

  return (
    <main className={pageShell}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Property types</h1>
          <p className={pageDescription}>
            Categories used to classify properties.
          </p>
        </div>
        {createPermission.allowed ? (
          <Link href="/property-types/new" className={primaryLink}>
            New property type
          </Link>
        ) : null}
      </div>

      <div className={`mt-6 overflow-x-auto ${card}`}>
        {propertyTypes.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No property types yet.
          </p>
        ) : (
          <table className={table}>
            <thead className={tableHead}>
              <tr>
                <th scope="col" className={tableHeaderCell}>
                  Name
                </th>
                <th scope="col" className={tableHeaderCell}>
                  Description
                </th>
                {hasActions ? (
                  <th scope="col" className={tableHeaderCell}>
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {propertyTypes.map((propertyType) => (
                <tr key={propertyType.type_id}>
                  <td
                    className={`${tableCell} font-medium text-black dark:text-zinc-50`}
                  >
                    {propertyType.type_name}
                  </td>
                  <td className={tableCell}>
                    {propertyType.description ?? "—"}
                  </td>
                  {hasActions ? (
                    <td className={tableCell}>
                      <div className="flex flex-col items-start gap-2">
                        {updatePermission.allowed ? (
                          <Link
                            href={`/property-types/${propertyType.type_id}/edit`}
                            className={secondaryLink}
                          >
                            Edit
                          </Link>
                        ) : null}
                        {deletePermission.allowed ? (
                          <DeleteForm
                            action={deletePropertyType.bind(
                              null,
                              propertyType.type_id,
                            )}
                            confirmMessage={`Delete property type "${propertyType.type_name}"? This cannot be undone.`}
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
