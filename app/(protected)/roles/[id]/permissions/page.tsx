import Link from "next/link";
import { notFound } from "next/navigation";

import { parsePositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { AccessDenied } from "../../../_components/access-denied";
import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
} from "../../../_components/styles";
import { saveRolePermissions } from "./actions";
import { PermissionForm } from "./permission-form";

export const dynamic = "force-dynamic";

export default async function RolePermissionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const [roleRead, permissionRead, rolePermissionRead, rolePermissionUpdate] =
    await Promise.all([
      getPermission("Role", "Read"),
      getPermission("Permission", "Read"),
      getPermission("RolePermission", "Read"),
      getPermission("RolePermission", "Update"),
    ]);

  if (
    !roleRead.allowed ||
    !permissionRead.allowed ||
    !rolePermissionRead.allowed
  ) {
    return (
      <AccessDenied message="You do not have permission to configure role permissions." />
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
        ...(roleRead.where ? [roleRead.where] : []),
      ],
    },
    select: { role_id: true, role_name: true },
  });

  if (!role) {
    notFound();
  }

  const [permissions, grants] = await Promise.all([
    prisma.permission.findMany({
      where: permissionRead.where ?? {},
      select: {
        permission_id: true,
        resource: true,
        action: true,
        scope: true,
      },
      orderBy: [
        { resource: "asc" },
        { action: "asc" },
        { scope: "asc" },
      ],
    }),
    prisma.rolePermission.findMany({
      where: {
        AND: [
          { role_id: id },
          ...(rolePermissionRead.where
            ? [rolePermissionRead.where]
            : []),
        ],
      },
      select: { permission_id: true },
    }),
  ]);

  return (
    <main className={pageShell}>
      <Link href="/roles" className={backLink}>
        ← Roles
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>Role permissions</h1>
      <p className={pageDescription}>
        Choose which permissions the &quot;{role.role_name}&quot; role should
        have.
      </p>
      <section className={`mt-8 w-full max-w-4xl p-6 ${card}`}>
        <PermissionForm
          action={saveRolePermissions.bind(null, id)}
          permissions={permissions}
          initialSelectedIds={grants.map((grant) => grant.permission_id)}
          canEdit={rolePermissionUpdate.allowed}
        />
      </section>
    </main>
  );
}
