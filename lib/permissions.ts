import { auth } from "@/auth";

import {
  getPermissionForUser,
  type PermissionAction,
  type PermissionResource,
  type PermissionResult,
} from "./permission-core";

export async function getPermission<R extends PermissionResource>(
  resource: R,
  action: PermissionAction,
): Promise<PermissionResult<R>> {
  const session = await auth();
  const userId = Number(session?.user?.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    return {
      allowed: false,
      scope: null,
      where: null,
      ownerId: null,
      tenantId: null,
      agentId: null,
    };
  }

  return getPermissionForUser(userId, resource, action);
}

export { PERMISSION_ACTIONS, PERMISSION_RESOURCES } from "./permission-core";
export { getLeaseOwnWhere } from "./permission-core";
export type {
  PermissionAction,
  PermissionResource,
  PermissionResult,
  PermissionScope,
} from "./permission-core";
