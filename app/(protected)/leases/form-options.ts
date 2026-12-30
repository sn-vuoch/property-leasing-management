import {
  getPermission,
  type PermissionResult,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type LeaseWriteMode = "all" | "agent" | "tenant" | "owner";

export type LeaseFormOptions = {
  mode: LeaseWriteMode;
  properties: {
    property_id: number;
    property_code: string;
    address: string;
    city: string;
  }[];
  tenants: { tenant_id: number; full_name: string }[];
  agents: { agent_id: number; full_name: string }[];
  fixedAgentId: number | null;
  fixedTenantId: number | null;
};

function getWriteMode(permission: PermissionResult<"Lease">): LeaseWriteMode | null {
  if (permission.scope !== "Own") {
    return "all";
  }

  if (permission.agentId !== null) {
    return "agent";
  }

  if (permission.tenantId !== null) {
    return "tenant";
  }

  if (permission.ownerId !== null) {
    return "owner";
  }

  return null;
}

export async function loadLeaseFormOptions(
  permission: PermissionResult<"Lease">,
): Promise<LeaseFormOptions | null> {
  const mode = getWriteMode(permission);

  if (!mode) {
    return null;
  }

  const ownerId = mode === "owner" ? permission.ownerId : null;

  if (mode === "owner" && ownerId === null) {
    return null;
  }

  const [propertyRead, tenantRead, agentRead] = await Promise.all([
    getPermission("Property", "Read"),
    getPermission("Tenant", "Read"),
    getPermission("Agent", "Read"),
  ]);
  const needsTenant = mode !== "tenant";
  const needsAgent = mode !== "agent";

  if (!propertyRead.allowed) {
    return null;
  }

  if (needsTenant && !tenantRead.allowed) {
    return null;
  }

  if (needsAgent && !agentRead.allowed) {
    return null;
  }

  const propertyWhere =
    mode === "owner" && ownerId !== null
      ? {
          AND: [propertyRead.where ?? {}, { owner_id: ownerId }],
        }
      : (propertyRead.where ?? {});

  const [properties, tenants, agents] = await Promise.all([
    prisma.property.findMany({
      where: propertyWhere,
      select: {
        property_id: true,
        property_code: true,
        address: true,
        city: true,
      },
      orderBy: [{ property_code: "asc" }, { property_id: "asc" }],
    }),
    needsTenant
      ? prisma.tenant.findMany({
          where: tenantRead.where ?? {},
          select: { tenant_id: true, full_name: true },
          orderBy: [{ full_name: "asc" }, { tenant_id: "asc" }],
        })
      : Promise.resolve([]),
    needsAgent
      ? prisma.agent.findMany({
          where: agentRead.where ?? {},
          select: { agent_id: true, full_name: true },
          orderBy: [{ full_name: "asc" }, { agent_id: "asc" }],
        })
      : Promise.resolve([]),
  ]);

  return {
    mode,
    properties,
    tenants,
    agents,
    fixedAgentId: mode === "agent" ? permission.agentId : null,
    fixedTenantId: mode === "tenant" ? permission.tenantId : null,
  };
}
