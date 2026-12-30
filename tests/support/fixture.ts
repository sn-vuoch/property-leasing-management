import bcrypt from "bcryptjs";

import type {
  PermissionAction,
  PermissionResource,
  PermissionScope,
} from "@/lib/permission-core";
import { prisma } from "@/lib/prisma";

export type TestPermission = {
  resource: PermissionResource;
  action: PermissionAction;
  scope: PermissionScope;
};

export const TEST_RESOURCES = [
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
] as const satisfies readonly PermissionResource[];

export const TEST_ACTIONS = [
  "Create",
  "Read",
  "Update",
  "Delete",
] as const satisfies readonly PermissionAction[];

export const TEST_SCOPES = ["All", "Own"] as const satisfies readonly PermissionScope[];

export type TestRoleName =
  | "Admin"
  | "Agent"
  | "Owner"
  | "Tenant"
  | "NoAccess"
  | "Empty";

export type TestUserKey =
  | "admin"
  | "agent1"
  | "agent2"
  | "owner1"
  | "owner2"
  | "tenant1"
  | "tenant2"
  | "inactiveTenant"
  | "nobody";

export const TEST_PASSWORD = "Password123!";
export const TEST_PASSWORD_HASH = bcrypt.hashSync(TEST_PASSWORD, 4);

function grants(
  resource: PermissionResource,
  actions: PermissionAction[],
  scope: PermissionScope,
): TestPermission[] {
  return actions.map((action) => ({ resource, action, scope }));
}

const ADMIN_PERMISSIONS = TEST_RESOURCES.flatMap((resource) =>
  grants(resource, [...TEST_ACTIONS], "All"),
);

const AGENT_PERMISSIONS = [
  ...grants("PropertyType", ["Read"], "All"),
  ...grants("Owner", ["Read"], "All"),
  ...grants("Property", ["Read"], "All"),
  ...grants("Tenant", ["Create", "Read", "Update"], "All"),
  ...grants("Lease", ["Create", "Read", "Update"], "Own"),
  ...grants("Payment", ["Create", "Read", "Update"], "Own"),
];

const OWNER_PERMISSIONS = [
  ...grants("Owner", ["Read"], "Own"),
  ...grants("Property", ["Read"], "Own"),
  ...grants("Lease", ["Read"], "Own"),
  ...grants("Payment", ["Read"], "Own"),
  ...grants("PropertyType", ["Read"], "All"),
];

const TENANT_PERMISSIONS = [
  ...grants("Tenant", ["Read"], "Own"),
  ...grants("Lease", ["Read"], "Own"),
  ...grants("Payment", ["Read"], "Own"),
];

/** The default permission table from AGENTS.md, rebuilt for test fixtures. */
export const ROLE_MATRIX: Record<
  "Admin" | "Agent" | "Owner" | "Tenant",
  TestPermission[]
> = {
  Admin: ADMIN_PERMISSIONS,
  Agent: AGENT_PERMISSIONS,
  Owner: OWNER_PERMISSIONS,
  Tenant: TENANT_PERMISSIONS,
};

export const PERMISSION_CATALOG: TestPermission[] = TEST_RESOURCES.flatMap(
  (resource) =>
    TEST_ACTIONS.flatMap((action) =>
      TEST_SCOPES.map((scope) => ({ resource, action, scope })),
    ),
);

export function permissionKey(permission: TestPermission): string {
  return `${permission.resource}:${permission.action}:${permission.scope}`;
}

export function dateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export type TestFixture = {
  roles: Record<TestRoleName, { role_id: number; role_name: string }>;
  users: Record<
    TestUserKey,
    {
      user_id: number;
      username: string;
      role_id: number;
      is_active: boolean | null;
    }
  >;
  propertyTypes: {
    condo: { type_id: number; type_name: string };
    house: { type_id: number; type_name: string };
    unused: { type_id: number; type_name: string };
  };
  owners: {
    o1: { owner_id: number; full_name: string };
    o2: { owner_id: number; full_name: string };
    o3: { owner_id: number; full_name: string };
    o4: { owner_id: number; full_name: string };
  };
  tenants: {
    t1: { tenant_id: number; full_name: string };
    t2: { tenant_id: number; full_name: string };
    t3: { tenant_id: number; full_name: string };
    t4: { tenant_id: number; full_name: string };
    t5: { tenant_id: number; full_name: string };
  };
  agents: {
    a1: { agent_id: number; full_name: string };
    a2: { agent_id: number; full_name: string };
    a3: { agent_id: number; full_name: string };
    a4: { agent_id: number; full_name: string };
  };
  properties: {
    p1: { property_id: number; property_code: string; owner_id: number };
    p2: { property_id: number; property_code: string; owner_id: number };
    p3: { property_id: number; property_code: string; owner_id: number };
    p4: { property_id: number; property_code: string; owner_id: number };
    p5: { property_id: number; property_code: string; owner_id: number };
    p6: { property_id: number; property_code: string; owner_id: number };
    p7: { property_id: number; property_code: string; owner_id: number };
  };
  leases: {
    l1: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
    l2: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
    l3: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
    l4: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
    l5: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
    l6: { lease_id: number; property_id: number; tenant_id: number; agent_id: number };
  };
  payments: {
    pay1: { payment_id: number; lease_id: number };
    pay2: { payment_id: number; lease_id: number };
    pay3: { payment_id: number; lease_id: number };
  };
  permissions: Map<string, number>;
};

/**
 * Insert a small, complete data set. It deliberately includes records for both
 * owners, tenants and agents so scope leaks are observable, plus one
 * unreferenced row of each deleteable type for CRUD tests.
 */
export async function seedBaseFixture(): Promise<TestFixture> {
  return prisma.$transaction(async (transaction) => {
    const roles = {} as TestFixture["roles"];

    for (const roleName of [
      "Admin",
      "Agent",
      "Owner",
      "Tenant",
      "NoAccess",
      "Empty",
    ] as const) {
      roles[roleName] = await transaction.role.create({
        data: { role_name: roleName },
        select: { role_id: true, role_name: true },
      });
    }

    await transaction.permission.createMany({ data: PERMISSION_CATALOG });
    const permissionRows = await transaction.permission.findMany({
      select: { permission_id: true, resource: true, action: true, scope: true },
    });
    const permissions = new Map<string, number>();

    for (const row of permissionRows) {
      if (row.resource && row.action && row.scope) {
        permissions.set(
          permissionKey({
            resource: row.resource as PermissionResource,
            action: row.action as PermissionAction,
            scope: row.scope as PermissionScope,
          }),
          row.permission_id,
        );
      }
    }

    await transaction.rolePermission.createMany({
      data: Object.entries(ROLE_MATRIX).flatMap(([roleName, rolePermissions]) =>
        rolePermissions.map((permission) => ({
          role_id: roles[roleName as keyof typeof ROLE_MATRIX].role_id,
          permission_id: permissions.get(permissionKey(permission))!,
        })),
      ),
    });

    const [condo, house, unused] = [
      await transaction.propertyType.create({
        data: { type_name: "Condo", description: "Condo unit" },
        select: { type_id: true, type_name: true },
      }),
      await transaction.propertyType.create({
        data: { type_name: "House", description: "Standalone house" },
        select: { type_id: true, type_name: true },
      }),
      await transaction.propertyType.create({
        data: { type_name: "Unused type" },
        select: { type_id: true, type_name: true },
      }),
    ];

    const [o1, o2, o3, o4] = [
      await transaction.owner.create({
        data: {
          full_name: "Owner One",
          phone: "010 000 001",
          email: "owner.one@example.test",
        },
        select: { owner_id: true, full_name: true },
      }),
      await transaction.owner.create({
        data: {
          full_name: "Owner Two",
          phone: "010 000 002",
          email: "owner.two@example.test",
        },
        select: { owner_id: true, full_name: true },
      }),
      await transaction.owner.create({
        data: {
          full_name: "Owner Three",
          phone: "010 000 003",
          email: "owner.three@example.test",
        },
        select: { owner_id: true, full_name: true },
      }),
      await transaction.owner.create({
        data: {
          full_name: "Owner Four",
          phone: "010 000 004",
          email: "owner.four@example.test",
        },
        select: { owner_id: true, full_name: true },
      }),
    ];

    const [t1, t2, t3, t4, t5] = [
      await transaction.tenant.create({
        data: {
          full_name: "Tenant One",
          national_id: "TEST-ID-1",
          phone: "020 000 001",
          email: "tenant.one@example.test",
        },
        select: { tenant_id: true, full_name: true },
      }),
      await transaction.tenant.create({
        data: {
          full_name: "Tenant Two",
          national_id: "TEST-ID-2",
          phone: "020 000 002",
          email: "tenant.two@example.test",
        },
        select: { tenant_id: true, full_name: true },
      }),
      await transaction.tenant.create({
        data: {
          full_name: "Tenant Three",
          national_id: "TEST-ID-3",
          phone: "020 000 003",
          email: "tenant.three@example.test",
        },
        select: { tenant_id: true, full_name: true },
      }),
      await transaction.tenant.create({
        data: {
          full_name: "Tenant Four",
          national_id: "TEST-ID-4",
          phone: "020 000 004",
          email: "tenant.four@example.test",
        },
        select: { tenant_id: true, full_name: true },
      }),
      await transaction.tenant.create({
        data: {
          full_name: "Tenant Five",
          national_id: "TEST-ID-5",
          phone: "020 000 005",
          email: "tenant.five@example.test",
        },
        select: { tenant_id: true, full_name: true },
      }),
    ];

    const [a1, a2, a3, a4] = [
      await transaction.agent.create({
        data: {
          full_name: "Agent One",
          phone: "030 000 001",
          email: "agent.one@example.test",
          hire_date: dateOnly("2023-01-01"),
        },
        select: { agent_id: true, full_name: true },
      }),
      await transaction.agent.create({
        data: {
          full_name: "Agent Two",
          phone: "030 000 002",
          email: "agent.two@example.test",
          hire_date: dateOnly("2023-01-02"),
        },
        select: { agent_id: true, full_name: true },
      }),
      await transaction.agent.create({
        data: {
          full_name: "Agent Three",
          phone: "030 000 003",
          email: "agent.three@example.test",
          hire_date: dateOnly("2023-01-03"),
        },
        select: { agent_id: true, full_name: true },
      }),
      await transaction.agent.create({
        data: {
          full_name: "Agent Four",
          phone: "030 000 004",
          email: "agent.four@example.test",
          hire_date: dateOnly("2023-01-04"),
        },
        select: { agent_id: true, full_name: true },
      }),
    ];

    const propertyData = [
      { code: "OWN-001", owner_id: o1.owner_id, type_id: condo.type_id },
      { code: "OTH-002", owner_id: o2.owner_id, type_id: house.type_id },
      { code: "OWN-003", owner_id: o1.owner_id, type_id: condo.type_id },
      { code: "OTH-004", owner_id: o2.owner_id, type_id: house.type_id },
      { code: "FREE-005", owner_id: o3.owner_id, type_id: condo.type_id },
      { code: "LEASE-006", owner_id: o3.owner_id, type_id: condo.type_id },
      { code: "DEL-007", owner_id: o3.owner_id, type_id: condo.type_id },
    ];
    const properties = [];

    for (const property of propertyData) {
      properties.push(
        await transaction.property.create({
          data: {
            owner_id: property.owner_id,
            type_id: property.type_id,
            property_code: property.code,
            address: `${property.code} Test Street`,
            city: "Test City",
            bedrooms: 2,
            area_sqm: "80.00",
            listed_rent: "500.00",
            property_status: "Available",
          },
          select: { property_id: true, property_code: true, owner_id: true },
        }),
      );
    }

    const [p1, p2, p3, p4, p5, p6, p7] = properties;

    const [l1, l2, l3, l4, l5, l6] = [
      await transaction.lease.create({
        data: {
          property_id: p1.property_id,
          tenant_id: t1.tenant_id,
          agent_id: a1.agent_id,
          start_date: dateOnly("2026-01-01"),
          end_date: dateOnly("2026-12-31"),
          rent_amount: "500.00",
          deposit_amount: "1000.00",
          lease_status: "Active",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
      await transaction.lease.create({
        data: {
          property_id: p2.property_id,
          tenant_id: t2.tenant_id,
          agent_id: a2.agent_id,
          start_date: dateOnly("2026-01-01"),
          end_date: dateOnly("2026-12-31"),
          rent_amount: "500.00",
          deposit_amount: "1000.00",
          lease_status: "Active",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
      await transaction.lease.create({
        data: {
          property_id: p3.property_id,
          tenant_id: t1.tenant_id,
          agent_id: a1.agent_id,
          start_date: dateOnly("2027-01-01"),
          end_date: dateOnly("2027-06-30"),
          rent_amount: "500.00",
          deposit_amount: "1000.00",
          lease_status: "Pending",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
      await transaction.lease.create({
        data: {
          property_id: p4.property_id,
          tenant_id: t2.tenant_id,
          agent_id: a2.agent_id,
          start_date: dateOnly("2027-01-01"),
          end_date: dateOnly("2027-06-30"),
          rent_amount: "500.00",
          deposit_amount: "1000.00",
          lease_status: "Pending",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
      await transaction.lease.create({
        data: {
          property_id: p5.property_id,
          tenant_id: t3.tenant_id,
          agent_id: a3.agent_id,
          start_date: dateOnly("2025-01-01"),
          end_date: dateOnly("2025-12-31"),
          lease_status: "Expired",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
      await transaction.lease.create({
        data: {
          property_id: p6.property_id,
          tenant_id: t2.tenant_id,
          agent_id: a2.agent_id,
          start_date: dateOnly("2024-01-01"),
          end_date: dateOnly("2024-12-31"),
          lease_status: "Expired",
        },
        select: {
          lease_id: true,
          property_id: true,
          tenant_id: true,
          agent_id: true,
        },
      }),
    ];

    const [pay1, pay2, pay3] = [
      await transaction.payment.create({
        data: {
          lease_id: l1.lease_id,
          payment_date: dateOnly("2026-01-05"),
          amount: "100.00",
          rent_month: dateOnly("2026-01-01"),
          payment_method: "Cash",
        },
        select: { payment_id: true, lease_id: true },
      }),
      await transaction.payment.create({
        data: {
          lease_id: l2.lease_id,
          payment_date: dateOnly("2026-01-06"),
          amount: "200.00",
          rent_month: dateOnly("2026-01-01"),
          payment_method: "Bank Transfer",
        },
        select: { payment_id: true, lease_id: true },
      }),
      await transaction.payment.create({
        data: {
          lease_id: l2.lease_id,
          payment_date: dateOnly("2026-01-07"),
          amount: "50.00",
          rent_month: dateOnly("2026-01-01"),
          payment_method: "QR",
        },
        select: { payment_id: true, lease_id: true },
      }),
    ];

    const accountData = [
      { username: "admin", roleName: "Admin" as const },
      { username: "agent1", roleName: "Agent" as const, agent_id: a1.agent_id },
      { username: "agent2", roleName: "Agent" as const, agent_id: a2.agent_id },
      { username: "owner1", roleName: "Owner" as const, owner_id: o1.owner_id },
      { username: "owner2", roleName: "Owner" as const, owner_id: o2.owner_id },
      {
        username: "tenant1",
        roleName: "Tenant" as const,
        tenant_id: t1.tenant_id,
      },
      {
        username: "tenant2",
        roleName: "Tenant" as const,
        tenant_id: t2.tenant_id,
      },
      {
        username: "inactive_tenant",
        roleName: "Tenant" as const,
        tenant_id: t3.tenant_id,
        is_active: false,
      },
      { username: "nobody", roleName: "NoAccess" as const },
    ] as const;

    for (const account of accountData) {
      await transaction.userAccount.create({
        data: {
          username: account.username,
          role_id: roles[account.roleName].role_id,
          owner_id: "owner_id" in account ? account.owner_id : null,
          tenant_id: "tenant_id" in account ? account.tenant_id : null,
          agent_id: "agent_id" in account ? account.agent_id : null,
          password_hash: TEST_PASSWORD_HASH,
          is_active: "is_active" in account ? account.is_active : true,
        },
      });
    }

    const userRows = await transaction.userAccount.findMany({
      select: { user_id: true, username: true, role_id: true, is_active: true },
    });
    const userByUsername = new Map(userRows.map((user) => [user.username, user]));

    return {
      roles,
      users: {
        admin: userByUsername.get("admin")!,
        agent1: userByUsername.get("agent1")!,
        agent2: userByUsername.get("agent2")!,
        owner1: userByUsername.get("owner1")!,
        owner2: userByUsername.get("owner2")!,
        tenant1: userByUsername.get("tenant1")!,
        tenant2: userByUsername.get("tenant2")!,
        inactiveTenant: userByUsername.get("inactive_tenant")!,
        nobody: userByUsername.get("nobody")!,
      },
      propertyTypes: { condo, house, unused },
      owners: { o1, o2, o3, o4 },
      tenants: { t1, t2, t3, t4, t5 },
      agents: { a1, a2, a3, a4 },
      properties: { p1, p2, p3, p4, p5, p6, p7 },
      leases: { l1, l2, l3, l4, l5, l6 },
      payments: { pay1, pay2, pay3 },
      permissions,
    };
  });
}

export async function addRolePermission(
  fixture: TestFixture,
  roleName: TestRoleName,
  permission: TestPermission,
): Promise<void> {
  const permissionId = fixture.permissions.get(permissionKey(permission));

  if (!permissionId) {
    throw new Error(`Unknown test permission ${permissionKey(permission)}.`);
  }

  await prisma.rolePermission.create({
    data: {
      role_id: fixture.roles[roleName].role_id,
      permission_id: permissionId,
    },
  });
}

export async function removeRolePermission(
  fixture: TestFixture,
  roleName: TestRoleName,
  permission: TestPermission,
): Promise<void> {
  const permissionId = fixture.permissions.get(permissionKey(permission));

  if (!permissionId) {
    throw new Error(`Unknown test permission ${permissionKey(permission)}.`);
  }

  await prisma.rolePermission.delete({
    where: {
      role_id_permission_id: {
        role_id: fixture.roles[roleName].role_id,
        permission_id: permissionId,
      },
    },
  });
}
