import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

import { PrismaClient } from "../lib/generated/prisma/client";

// Demo-only credentials. The database stores only the bcrypt hashes.
const DEMO_PASSWORD = "Password123!";
const BCRYPT_ROUNDS = 10;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and fill in your PostgreSQL connection string.",
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

type Action = "Create" | "Read" | "Update" | "Delete";
type Scope = "All" | "Own";
type PermissionSeed = { resource: string; action: Action; scope: Scope };

const ROLES = ["Admin", "Agent", "Owner", "Tenant"] as const;
type RoleName = (typeof ROLES)[number];

const ACTIONS: Action[] = ["Create", "Read", "Update", "Delete"];
const RESOURCES = [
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
];

const permissionKey = (permission: PermissionSeed) =>
  `${permission.resource}:${permission.action}:${permission.scope}`;

const grant = (
  resource: string,
  actions: Action[],
  scope: Scope,
): PermissionSeed[] => actions.map((action) => ({ resource, action, scope }));

const adminPermissions = RESOURCES.flatMap((resource) =>
  grant(resource, ACTIONS, "All"),
);

const agentPermissions = [
  ...grant("PropertyType", ["Read"], "All"),
  ...grant("Owner", ["Read"], "All"),
  ...grant("Property", ["Read"], "All"),
  ...grant("Tenant", ["Create", "Read", "Update"], "All"),
  ...grant("Lease", ["Create", "Read", "Update"], "Own"),
  ...grant("Payment", ["Create", "Read", "Update"], "Own"),
];

const ownerPermissions = [
  ...grant("Owner", ["Read"], "Own"),
  ...grant("Property", ["Read"], "Own"),
  ...grant("Lease", ["Read"], "Own"),
  ...grant("Payment", ["Read"], "Own"),
  ...grant("PropertyType", ["Read"], "All"),
];

const tenantPermissions = [
  ...grant("Tenant", ["Read"], "Own"),
  ...grant("Lease", ["Read"], "Own"),
  ...grant("Payment", ["Read"], "Own"),
];

const rolePermissions: Record<RoleName, PermissionSeed[]> = {
  Admin: adminPermissions,
  Agent: agentPermissions,
  Owner: ownerPermissions,
  Tenant: tenantPermissions,
};

const allPermissions = Array.from(
  new Map(
    Object.values(rolePermissions)
      .flat()
      .map((permission) => [permissionKey(permission), permission] as const),
  ).values(),
);

const propertyTypeSeeds = [
  {
    type_name: "Condo",
    description: "Apartment unit in a managed building",
  },
  {
    type_name: "House",
    description: "Standalone residential house",
  },
  {
    type_name: "Apartment",
    description: "Unit in a multi-unit rental building",
  },
];

const ownerSeeds = [
  {
    key: "O1",
    full_name: "Sokha Chan",
    phone: "012 345 678",
    email: "sokha.chan@example.com",
    address: "12 Riverside Road, Phnom Penh",
  },
  {
    key: "O2",
    full_name: "Dara Lim",
    phone: "098 765 432",
    email: "dara.lim@example.com",
    address: "45 Pub Street Lane, Siem Reap",
  },
  {
    key: "O3",
    full_name: "Sreymom Keo",
    phone: "011 222 333",
    email: "sreymom.keo@example.com",
    address: "23 Riverfront, Battambang",
  },
];

const tenantSeeds = [
  {
    key: "T1",
    full_name: "Sophea Meas",
    national_id: "ID-1001",
    phone: "017 555 111",
    email: "sophea.meas@example.com",
  },
  {
    key: "T2",
    full_name: "Vannak Chhorn",
    national_id: "ID-1002",
    phone: "016 555 222",
    email: "vannak.chhorn@example.com",
  },
  {
    key: "T3",
    full_name: "Bopha Nuon",
    national_id: "ID-1003",
    phone: "015 555 333",
    email: "bopha.nuon@example.com",
  },
];

const agentSeeds = [
  {
    key: "A1",
    full_name: "Dara Sok",
    phone: "012 777 888",
    email: "dara.sok@example.com",
    hire_date: "2022-03-15",
  },
  {
    key: "A2",
    full_name: "Sokheng Chea",
    phone: "098 777 999",
    email: "sokheng.chea@example.com",
    hire_date: "2021-07-01",
  },
  {
    key: "A3",
    full_name: "Chenda Mao",
    phone: "011 777 000",
    email: "chenda.mao@example.com",
    hire_date: "2023-01-10",
  },
];

const propertySeeds = [
  {
    code: "PP-001",
    owner: "O1",
    type: "Condo",
    address: "12 Riverside Road",
    city: "Phnom Penh",
    bedrooms: 2,
    area_sqm: "85.50",
    listed_rent: "500.00",
    property_status: "Available",
  },
  {
    code: "SR-001",
    owner: "O1",
    type: "House",
    address: "45 Pub Street Lane",
    city: "Siem Reap",
    bedrooms: 3,
    area_sqm: "120.00",
    listed_rent: "700.00",
    property_status: "Available",
  },
  {
    code: "PP-002",
    owner: "O2",
    type: "Apartment",
    address: "8 Norodom Boulevard",
    city: "Phnom Penh",
    bedrooms: 1,
    area_sqm: "45.00",
    listed_rent: "350.00",
    property_status: "Available",
  },
  {
    code: "BB-001",
    owner: "O2",
    type: "House",
    address: "23 Riverfront",
    city: "Battambang",
    bedrooms: 3,
    area_sqm: "140.00",
    listed_rent: "800.00",
    property_status: "Maintenance",
  },
  {
    code: "SH-001",
    owner: "O3",
    type: "Condo",
    address: "5 Ochheuteal Road",
    city: "Sihanoukville",
    bedrooms: 2,
    area_sqm: "70.00",
    listed_rent: "450.00",
    property_status: "Inactive",
  },
];

// In this fixed data set, (property, start_date) is unique for each lease.
const leaseSeeds = [
  {
    code: "L1",
    property: "PP-001",
    tenant: "T1",
    agent: "A1",
    start_date: "2026-01-01",
    end_date: "2027-12-31",
    rent_amount: "500.00",
    deposit_amount: "1000.00",
    lease_status: "Active",
  },
  {
    code: "L2",
    property: "SR-001",
    tenant: "T2",
    agent: "A2",
    start_date: "2025-01-01",
    end_date: "2025-12-31",
    rent_amount: "700.00",
    deposit_amount: "1400.00",
    lease_status: "Expired",
  },
  {
    code: "L3",
    property: "SR-001",
    tenant: "T3",
    agent: "A1",
    start_date: "2026-01-01",
    end_date: "2027-06-30",
    rent_amount: "700.00",
    deposit_amount: "1400.00",
    lease_status: "Active",
  },
  {
    code: "L4",
    property: "PP-002",
    tenant: "T2",
    agent: "A1",
    start_date: "2027-02-01",
    end_date: "2028-01-31",
    rent_amount: "350.00",
    deposit_amount: "350.00",
    lease_status: "Pending",
  },
  {
    code: "L5",
    property: "BB-001",
    tenant: "T3",
    agent: "A2",
    start_date: "2026-02-01",
    end_date: "2026-09-30",
    rent_amount: "800.00",
    deposit_amount: "800.00",
    lease_status: "Terminated",
  },
  {
    code: "L6",
    property: "SH-001",
    tenant: "T1",
    agent: "A3",
    start_date: "2026-01-01",
    end_date: "2026-06-30",
    rent_amount: "450.00",
    deposit_amount: "900.00",
    lease_status: "Expired",
  },
];

const paymentSeeds = [
  {
    lease: "L1",
    payment_date: "2026-10-05",
    amount: "300.00",
    rent_month: "2026-10-01",
    payment_method: "Cash",
  },
  {
    lease: "L1",
    payment_date: "2026-10-20",
    amount: "200.00",
    rent_month: "2026-10-01",
    payment_method: "Bank Transfer",
  },
  {
    lease: "L1",
    payment_date: "2026-11-05",
    amount: "500.00",
    rent_month: "2026-11-01",
    payment_method: "QR",
  },
  {
    lease: "L1",
    payment_date: "2026-12-05",
    amount: "500.00",
    rent_month: "2026-12-01",
    payment_method: "Bank Transfer",
  },
  {
    lease: "L2",
    payment_date: "2025-01-05",
    amount: "700.00",
    rent_month: "2025-01-01",
    payment_method: "Cash",
  },
  {
    lease: "L2",
    payment_date: "2025-02-05",
    amount: "700.00",
    rent_month: "2025-02-01",
    payment_method: "Bank Transfer",
  },
  {
    lease: "L3",
    payment_date: "2026-11-05",
    amount: "700.00",
    rent_month: "2026-11-01",
    payment_method: "Cash",
  },
  {
    lease: "L3",
    payment_date: "2026-12-05",
    amount: "700.00",
    rent_month: "2026-12-01",
    payment_method: "QR",
  },
  {
    lease: "L5",
    payment_date: "2026-02-05",
    amount: "800.00",
    rent_month: "2026-02-01",
    payment_method: "Bank Transfer",
  },
  {
    lease: "L5",
    payment_date: "2026-03-05",
    amount: "400.00",
    rent_month: "2026-03-01",
    payment_method: "Cash",
  },
  {
    lease: "L6",
    payment_date: "2026-01-05",
    amount: "450.00",
    rent_month: "2026-01-01",
    payment_method: "Cash",
  },
  {
    lease: "L6",
    payment_date: "2026-02-05",
    amount: "450.00",
    rent_month: "2026-02-01",
    payment_method: "QR",
  },
];

const userSeeds = [
  {
    username: "admin",
    role: "Admin",
    owner: null,
    tenant: null,
    agent: null,
    is_active: true,
  },
  {
    username: "agent1",
    role: "Agent",
    owner: null,
    tenant: null,
    agent: "A1",
    is_active: true,
  },
  {
    username: "agent2",
    role: "Agent",
    owner: null,
    tenant: null,
    agent: "A2",
    is_active: false,
  },
  {
    username: "owner1",
    role: "Owner",
    owner: "O1",
    tenant: null,
    agent: null,
    is_active: true,
  },
  {
    username: "owner2",
    role: "Owner",
    owner: "O2",
    tenant: null,
    agent: null,
    is_active: true,
  },
  {
    username: "tenant1",
    role: "Tenant",
    owner: null,
    tenant: "T1",
    agent: null,
    is_active: true,
  },
  {
    username: "tenant2",
    role: "Tenant",
    owner: null,
    tenant: "T2",
    agent: null,
    is_active: true,
  },
];

const dateOnly = (value: string) => new Date(`${value}T00:00:00.000Z`);

function requireId(ids: Map<string, number>, key: string): number {
  const id = ids.get(key);

  if (id === undefined) {
    throw new Error(`Seed data is missing an id for "${key}"`);
  }

  return id;
}

async function seed() {
  const passwordHashes = new Map<string, string>();

  for (const user of userSeeds) {
    passwordHashes.set(
      user.username,
      await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS),
    );
  }

  await prisma.$transaction(
    async (tx) => {
      const roleIds = new Map<string, number>();

      for (const roleName of ROLES) {
        const role = await tx.role.upsert({
          where: { role_name: roleName },
          update: {},
          create: { role_name: roleName },
        });

        roleIds.set(roleName, role.role_id);
      }

      const permissionIds = new Map<string, number>();

      for (const permission of allPermissions) {
        const row = await tx.permission.upsert({
          where: { resource_action_scope: permission },
          update: {},
          create: permission,
        });

        permissionIds.set(permissionKey(permission), row.permission_id);
      }

      for (const roleName of ROLES) {
        const roleId = requireId(roleIds, roleName);

        for (const permission of rolePermissions[roleName]) {
          const permissionId = requireId(
            permissionIds,
            permissionKey(permission),
          );

          await tx.rolePermission.upsert({
            where: {
              role_id_permission_id: {
                role_id: roleId,
                permission_id: permissionId,
              },
            },
            update: {},
            create: {
              role_id: roleId,
              permission_id: permissionId,
            },
          });
        }
      }

      const propertyTypeIds = new Map<string, number>();

      for (const type of propertyTypeSeeds) {
        const row = await tx.propertyType.upsert({
          where: { type_name: type.type_name },
          update: { description: type.description },
          create: type,
        });

        propertyTypeIds.set(type.type_name, row.type_id);
      }

      const ownerIds = new Map<string, number>();

      for (const owner of ownerSeeds) {
        const row = await tx.owner.upsert({
          where: { email: owner.email },
          update: {
            full_name: owner.full_name,
            phone: owner.phone,
            address: owner.address,
          },
          create: {
            full_name: owner.full_name,
            phone: owner.phone,
            email: owner.email,
            address: owner.address,
          },
        });

        ownerIds.set(owner.key, row.owner_id);
      }

      const tenantIds = new Map<string, number>();

      for (const tenant of tenantSeeds) {
        const row = await tx.tenant.upsert({
          where: { national_id: tenant.national_id },
          update: {
            full_name: tenant.full_name,
            phone: tenant.phone,
            email: tenant.email,
          },
          create: {
            full_name: tenant.full_name,
            national_id: tenant.national_id,
            phone: tenant.phone,
            email: tenant.email,
          },
        });

        tenantIds.set(tenant.key, row.tenant_id);
      }

      const agentIds = new Map<string, number>();

      for (const agent of agentSeeds) {
        const row = await tx.agent.upsert({
          where: { email: agent.email },
          update: {
            full_name: agent.full_name,
            phone: agent.phone,
            hire_date: dateOnly(agent.hire_date),
          },
          create: {
            full_name: agent.full_name,
            phone: agent.phone,
            email: agent.email,
            hire_date: dateOnly(agent.hire_date),
          },
        });

        agentIds.set(agent.key, row.agent_id);
      }

      const propertyIds = new Map<string, number>();

      for (const property of propertySeeds) {
        const data = {
          owner_id: requireId(ownerIds, property.owner),
          type_id: requireId(propertyTypeIds, property.type),
          address: property.address,
          city: property.city,
          bedrooms: property.bedrooms,
          area_sqm: property.area_sqm,
          listed_rent: property.listed_rent,
          property_status: property.property_status,
        };

        const row = await tx.property.upsert({
          where: { property_code: property.code },
          update: data,
          create: { property_code: property.code, ...data },
        });

        propertyIds.set(property.code, row.property_id);
      }

      for (const user of userSeeds) {
        const passwordHash = passwordHashes.get(user.username);

        if (passwordHash === undefined) {
          throw new Error(`Missing password hash for "${user.username}"`);
        }

        const data = {
          role_id: requireId(roleIds, user.role),
          owner_id: user.owner ? requireId(ownerIds, user.owner) : null,
          tenant_id: user.tenant ? requireId(tenantIds, user.tenant) : null,
          agent_id: user.agent ? requireId(agentIds, user.agent) : null,
          password_hash: passwordHash,
          is_active: user.is_active,
        };

        await tx.userAccount.upsert({
          where: { username: user.username },
          update: data,
          create: { username: user.username, ...data },
        });
      }

      const leaseIds = new Map<string, number>();

      for (const lease of leaseSeeds) {
        const propertyId = requireId(propertyIds, lease.property);
        const startDate = dateOnly(lease.start_date);
        const data = {
          property_id: propertyId,
          tenant_id: requireId(tenantIds, lease.tenant),
          agent_id: requireId(agentIds, lease.agent),
          start_date: startDate,
          end_date: dateOnly(lease.end_date),
          rent_amount: lease.rent_amount,
          deposit_amount: lease.deposit_amount,
          lease_status: lease.lease_status,
        };

        const existing = await tx.lease.findFirst({
          where: { property_id: propertyId, start_date: startDate },
        });

        const row = existing
          ? await tx.lease.update({
              where: { lease_id: existing.lease_id },
              data,
            })
          : await tx.lease.create({ data });

        leaseIds.set(lease.code, row.lease_id);
      }

      for (const payment of paymentSeeds) {
        const data = {
          lease_id: requireId(leaseIds, payment.lease),
          payment_date: dateOnly(payment.payment_date),
          amount: payment.amount,
          rent_month: dateOnly(payment.rent_month),
          payment_method: payment.payment_method,
        };

        const existing = await tx.payment.findFirst({ where: data });

        if (existing) {
          await tx.payment.update({
            where: { payment_id: existing.payment_id },
            data,
          });
        } else {
          await tx.payment.create({ data });
        }
      }
    },
    { timeout: 60_000 },
  );

  const [
    roles,
    permissions,
    rolePermissionsCount,
    userAccounts,
    propertyTypes,
    owners,
    properties,
    tenants,
    agents,
    leases,
    payments,
  ] = await Promise.all([
    prisma.role.count(),
    prisma.permission.count(),
    prisma.rolePermission.count(),
    prisma.userAccount.count(),
    prisma.propertyType.count(),
    prisma.owner.count(),
    prisma.property.count(),
    prisma.tenant.count(),
    prisma.agent.count(),
    prisma.lease.count(),
    prisma.payment.count(),
  ]);

  console.log(
    `Seed complete: ${roles} roles, ${permissions} permissions, ${rolePermissionsCount} role grants, ${userAccounts} users, ${propertyTypes} property types, ${owners} owners, ${properties} properties, ${tenants} tenants, ${agents} agents, ${leases} leases, ${payments} payments.`,
  );
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
