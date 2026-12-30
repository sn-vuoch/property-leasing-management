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
import { createPropertyType } from "../actions";
import { propertyTypeFields } from "../fields";

export const dynamic = "force-dynamic";

export default async function NewPropertyTypePage() {
  const permission = await getPermission("PropertyType", "Create");

  if (!permission.allowed) {
    return (
      <AccessDenied message="You do not have permission to create property types." />
    );
  }

  return (
    <main className={pageShell}>
      <Link href="/property-types" className={backLink}>
        ← Property types
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>New property type</h1>
      <p className={pageDescription}>
        Add a category that properties can be classified under.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={createPropertyType}
          fields={propertyTypeFields}
          submitLabel="Create property type"
          cancelHref="/property-types"
        />
      </section>
    </main>
  );
}
