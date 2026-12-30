import { getPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type UserFormOptions = {
  roles: { role_id: number; role_name: string }[];
  owners: { owner_id: number; full_name: string }[];
  tenants: { tenant_id: number; full_name: string }[];
  agents: { agent_id: number; full_name: string }[];
};

export async function loadUserFormOptions(): Promise<UserFormOptions | null> {
  const [roleRead, ownerRead, tenantRead, agentRead] = await Promise.all([
    getPermission("Role", "Read"),
    getPermission("Owner", "Read"),
    getPermission("Tenant", "Read"),
    getPermission("Agent", "Read"),
  ]);

  if (
    !roleRead.allowed ||
    !ownerRead.allowed ||
    !tenantRead.allowed ||
    !agentRead.allowed
  ) {
    return null;
  }

  const [roles, owners, tenants, agents] = await Promise.all([
    prisma.role.findMany({
      where: roleRead.where ?? {},
      select: { role_id: true, role_name: true },
      orderBy: [{ role_name: "asc" }, { role_id: "asc" }],
    }),
    prisma.owner.findMany({
      where: ownerRead.where ?? {},
      select: { owner_id: true, full_name: true },
      orderBy: [{ full_name: "asc" }, { owner_id: "asc" }],
    }),
    prisma.tenant.findMany({
      where: tenantRead.where ?? {},
      select: { tenant_id: true, full_name: true },
      orderBy: [{ full_name: "asc" }, { tenant_id: "asc" }],
    }),
    prisma.agent.findMany({
      where: agentRead.where ?? {},
      select: { agent_id: true, full_name: true },
      orderBy: [{ full_name: "asc" }, { agent_id: "asc" }],
    }),
  ]);

  return { roles, owners, tenants, agents };
}
