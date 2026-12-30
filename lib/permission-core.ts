import type { Prisma } from "./generated/prisma/client";
import { prisma } from "./prisma";

export const PERMISSION_RESOURCES = [
  "PropertyType",
  "Owner",
  "Property",
  "Tenant",
  "Agent",
  "Lease",
  "Payment",
  "UserAccount",
  "Role",
  "Permission",
  "RolePermission",
] as const;

export type PermissionResource = (typeof PERMISSION_RESOURCES)[number];

export const PERMISSION_ACTIONS = [
  "Create",
  "Read",
  "Update",
  "Delete",
] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export type PermissionScope = "All" | "Own";

type OwnWhereMap = {
  Owner: Prisma.OwnerWhereInput;
  Property: Prisma.PropertyWhereInput;
  Tenant: Prisma.TenantWhereInput;
  Lease: Prisma.LeaseWhereInput;
  Payment: Prisma.PaymentWhereInput;
};

type OwnWhereResource = keyof OwnWhereMap;

export type OwnScopeWhere<R extends PermissionResource> = R extends OwnWhereResource
  ? OwnWhereMap[R]
  : never;

export type PermissionResult<R extends PermissionResource> = {
  allowed: boolean;
  scope: PermissionScope | null;
  where: OwnScopeWhere<R> | null;
  ownerId: number | null;
  tenantId: number | null;
  agentId: number | null;
};

type OwnWhere = OwnWhereMap[OwnWhereResource];

type AccountLinks = {
  ownerId: number | null;
  tenantId: number | null;
  agentId: number | null;
};

/**
 * The lease-level condition for an Own-scope account. Agent, Tenant and Owner
 * links are mutually exclusive in UserAccount, so the first matching link is
 * the whole condition. The same condition describes a lease and the leases
 * that own a Payment.
 */
export function getLeaseOwnWhere(
  links: Pick<AccountLinks, "agentId" | "tenantId" | "ownerId">,
): Prisma.LeaseWhereInput | null {
  if (links.agentId !== null) {
    return { agent_id: links.agentId };
  }
  if (links.tenantId !== null) {
    return { tenant_id: links.tenantId };
  }
  if (links.ownerId !== null) {
    return { property: { owner_id: links.ownerId } };
  }
  return null;
}

function denied<R extends PermissionResource>(): PermissionResult<R> {
  return {
    allowed: false,
    scope: null,
    where: null,
    ownerId: null,
    tenantId: null,
    agentId: null,
  };
}

function buildOwnWhere(
  resource: PermissionResource,
  links: AccountLinks,
): OwnWhere | null {
  switch (resource) {
    case "Owner":
      return links.ownerId === null ? null : { owner_id: links.ownerId };
    case "Property":
      return links.ownerId === null ? null : { owner_id: links.ownerId };
    case "Tenant":
      return links.tenantId === null ? null : { tenant_id: links.tenantId };
    case "Lease":
      return getLeaseOwnWhere(links);
    case "Payment": {
      const leaseWhere = getLeaseOwnWhere(links);
      return leaseWhere ? { lease: leaseWhere } : null;
    }
    default:
      return null;
  }
}

export async function getPermissionForUser<R extends PermissionResource>(
  userId: number,
  resource: R,
  action: PermissionAction,
): Promise<PermissionResult<R>> {
  if (!Number.isInteger(userId) || userId <= 0) {
    return denied();
  }

  const account = await prisma.userAccount.findUnique({
    where: { user_id: userId },
    select: {
      is_active: true,
      owner_id: true,
      tenant_id: true,
      agent_id: true,
      role: {
        select: {
          rolePermissions: {
            where: {
              permission: {
                resource,
                action,
              },
            },
            select: {
              permission: {
                select: { scope: true },
              },
            },
          },
        },
      },
    },
  });

  if (!account || account.is_active !== true) {
    return denied();
  }

  const scopes = new Set(
    account.role.rolePermissions.map(
      (rolePermission) => rolePermission.permission.scope,
    ),
  );

  const links: AccountLinks = {
    ownerId: account.owner_id,
    tenantId: account.tenant_id,
    agentId: account.agent_id,
  };

  if (scopes.has("All")) {
    return {
      allowed: true,
      scope: "All",
      where: null,
      ...links,
    };
  }

  if (!scopes.has("Own")) {
    return denied();
  }

  const ownWhere = buildOwnWhere(resource, links);

  if (!ownWhere) {
    return denied();
  }

  return {
    allowed: true,
    scope: "Own",
    where: ownWhere as OwnScopeWhere<R>,
    ...links,
  };
}
