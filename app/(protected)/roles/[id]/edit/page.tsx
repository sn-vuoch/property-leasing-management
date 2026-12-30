import Link from "next/link";
import { notFound } from "next/navigation";

import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import {
  RecordForm,
  type RecordFormField,
} from "../../../_components/record-form";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../../_components/styles";
import { updateRole } from "../../actions";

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

export default async function EditRolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [readPermission, updatePermission] = await Promise.all([
    getPermission("Role", "Read"),
    getPermission("Role", "Update"),
  ]);

  if (!readPermission.allowed || !updatePermission.allowed) {
    return (
      <AccessDenied message="You do not have permission to edit roles." />
    );
  }

  const id = parsePositiveId(rawId);

  if (id === null) {
    notFound();
  }

  const role = await prisma.role.findFirst({
    where: {
      AND: [
        { role_id: id },
        ...(readPermission.where ? [readPermission.where] : []),
        ...(updatePermission.where ? [updatePermission.where] : []),
      ],
    },
  });

  if (!role) {
    notFound();
  }

  return (
    <main className={pageShell}>
      <Link href="/roles" className={backLink}>
        ← Roles
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Edit role</h1>
      <p className={pageDescription}>
        Change the name of &quot;{role.role_name}&quot;.
      </p>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        Permissions are configured from the role&apos;s Permissions link on the
        roles list.
      </p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <RecordForm
          action={updateRole.bind(null, id)}
          fields={roleFields}
          initialValues={{ role_name: role.role_name }}
          submitLabel="Save changes"
          cancelHref="/roles"
        />
      </section>
    </main>
  );
}
