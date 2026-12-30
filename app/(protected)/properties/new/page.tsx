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
  primaryLink,
  secondaryLink,
} from "../../_components/styles";
import { createProperty } from "../actions";
import { buildPropertyFields } from "../fields";
import { loadPropertyFormOptions } from "../form-options";

export const dynamic = "force-dynamic";

export default async function NewPropertyPage() {
  const permission = await getPermission("Property", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create properties." />
    );
  }

  const options = await loadPropertyFormOptions();

  if (!options) {
    return (
      <AccessDenied message="You need permission to view owners and property types to create a property." />
    );
  }

  const owners =
    permission.scope === "Own"
      ? options.owners.filter(
          (owner) => owner.owner_id === permission.ownerId,
        )
      : options.owners;

  if (owners.length === 0 || options.propertyTypes.length === 0) {
    const [ownerCreate, propertyTypeCreate] = await Promise.all([
      getPermission("Owner", "Create"),
      getPermission("PropertyType", "Create"),
    ]);

    return (
      <main className={pageShell}>
        <Link href="/properties" className={backLink}>
          ← Properties
        </Link>
        <h1 className={`mt-3 ${pageTitle}`}>New property</h1>
        <p className={pageDescription}>
          A property needs an owner and a property type before it can be
          created.
        </p>
        <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            Setup required
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
            {owners.length === 0 ? (
              <li>No owner is available to select.</li>
            ) : null}
            {options.propertyTypes.length === 0 ? (
              <li>No property type is available to select.</li>
            ) : null}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {owners.length === 0 && ownerCreate.allowed ? (
              <Link href="/owners/new" className={primaryLink}>
                New owner
              </Link>
            ) : null}
            {options.propertyTypes.length === 0 &&
            propertyTypeCreate.allowed ? (
              <Link href="/property-types/new" className={primaryLink}>
                New property type
              </Link>
            ) : null}
            <Link href="/properties" className={secondaryLink}>
              Back to properties
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/properties" className={backLink}>
        ← Properties
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New property</h1>
      <p className={pageDescription}>
        Add a property and choose the owner and property type it belongs to.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createProperty}
          fields={buildPropertyFields({
            owners,
            propertyTypes: options.propertyTypes,
          })}
          submitLabel="Create property"
          cancelHref="/properties"
        />
      </section>
    </main>
  );
}
