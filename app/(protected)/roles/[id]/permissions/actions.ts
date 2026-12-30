"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/lib/form-state";
import { isPositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { isForeignKeyConstraintError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";
import { permissionIdsSchema } from "@/lib/validation/role-permission";

const READ_DENIED = "You do not have permission to configure role permissions.";
const UPDATE_DENIED =
  "You need RolePermission Update permission to save permissions.";
const INVALID_SELECTION =
  "One or more selected permissions are invalid. Reload and try again.";
const FOREIGN_KEY_MESSAGE =
  "The role or one of its permissions is no longer available. Reload and try again.";

export async function saveRolePermissions(
  roleId: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  void _previousState;

  if (!isPositiveId(roleId)) {
    return { formError: "Invalid role." };
  }

  const [
    roleRead,
    permissionRead,
    rolePermissionRead,
    rolePermissionUpdate,
  ] = await Promise.all([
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
    return { formError: READ_DENIED };
  }

  if (!rolePermissionUpdate.allowed) {
    return { formError: UPDATE_DENIED };
  }

  const role = await prisma.role.findFirst({
    where: {
      AND: [
        { role_id: roleId },
        ...(roleRead.where ? [roleRead.where] : []),
      ],
    },
    select: { role_id: true },
  });

  if (!role) {
    return { formError: "This role was not found." };
  }

  const permissionRows = await prisma.permission.findMany({
    where: permissionRead.where ?? {},
    select: { permission_id: true },
  });
  const catalogIds = new Set(
    permissionRows.map((permission) => permission.permission_id),
  );
  const submittedIds = formData
    .getAll("permission_ids")
    .filter((value): value is string => typeof value === "string");
  const parsed = permissionIdsSchema.safeParse(submittedIds);

  if (!parsed.success) {
    return { formError: INVALID_SELECTION };
  }

  const desiredIds = parsed.data;

  if (desiredIds.some((id) => !catalogIds.has(id))) {
    return { formError: INVALID_SELECTION };
  }

  const currentGrants = await prisma.rolePermission.findMany({
    where: {
      AND: [
        { role_id: roleId },
        ...(rolePermissionRead.where
          ? [rolePermissionRead.where]
          : []),
      ],
    },
    select: { permission_id: true },
  });
  const currentIds = new Set(
    currentGrants.map((grant) => grant.permission_id),
  );
  const desiredSet = new Set(desiredIds);
  const additions = desiredIds.filter((id) => !currentIds.has(id));
  const removals = [...currentIds].filter((id) => !desiredSet.has(id));

  if (additions.length > 0) {
    const createPermission = await getPermission("RolePermission", "Create");

    if (!createPermission.allowed) {
      return {
        formError: "You do not have permission to add role permissions.",
      };
    }
  }

  if (removals.length > 0) {
    const deletePermission = await getPermission("RolePermission", "Delete");

    if (!deletePermission.allowed) {
      return {
        formError: "You do not have permission to remove role permissions.",
      };
    }
  }

  if (additions.length > 0 || removals.length > 0) {
    try {
      await prisma.$transaction(async (transaction) => {
        if (additions.length > 0) {
          await transaction.rolePermission.createMany({
            data: additions.map((permissionId) => ({
              role_id: roleId,
              permission_id: permissionId,
            })),
            skipDuplicates: true,
          });
        }

        if (removals.length > 0) {
          await transaction.rolePermission.deleteMany({
            where: {
              role_id: roleId,
              permission_id: { in: removals },
            },
          });
        }
      });
    } catch (error) {
      if (isForeignKeyConstraintError(error)) {
        return { formError: FOREIGN_KEY_MESSAGE };
      }

      throw error;
    }
  }

  revalidatePath(`/roles/${roleId}/permissions`);
  revalidatePath("/roles");
  redirect(`/roles/${roleId}/permissions`);
}
