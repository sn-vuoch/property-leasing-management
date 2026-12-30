import { beforeEach, describe, expect, it } from "vitest";

import {
  getPermissionForUser,
  type PermissionAction,
  type PermissionResource,
} from "@/lib/permission-core";
import { prisma } from "@/lib/prisma";

import {
  addRolePermission,
  permissionKey,
  removeRolePermission,
  ROLE_MATRIX,
  seedBaseFixture,
  TEST_ACTIONS,
  TEST_PASSWORD_HASH,
  TEST_RESOURCES,
  type TestFixture,
} from "./support/fixture";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
});

const roleUser: Record<
  keyof typeof ROLE_MATRIX,
  keyof TestFixture["users"]
> = {
  Admin: "admin",
  Agent: "agent1",
  Owner: "owner1",
  Tenant: "tenant1",
};

describe("role permissions", () => {
  it.each(Object.keys(ROLE_MATRIX) as Array<keyof typeof ROLE_MATRIX>)(
    "%s can perform exactly the permissions in the required matrix",
    async (roleName) => {
      const userId = fixture.users[roleUser[roleName]].user_id;
      const expected = new Map(
        ROLE_MATRIX[roleName].map((permission) => [
          permissionKey(permission),
          permission,
        ]),
      );

      for (const resource of TEST_RESOURCES) {
        for (const action of TEST_ACTIONS) {
          const result = await getPermissionForUser(
            userId,
            resource as PermissionResource,
            action as PermissionAction,
          );
          const matching = [...expected.values()].filter(
            (permission) =>
              permission.resource === resource && permission.action === action,
          );

          if (matching.length === 0) {
            expect(result.allowed, `${roleName} ${resource} ${action}`).toBe(
              false,
            );
            expect(result.scope).toBeNull();
            expect(result.where).toBeNull();
          } else {
            expect(result.allowed, `${roleName} ${resource} ${action}`).toBe(
              true,
            );
            expect(result.scope).toBe(matching[0].scope);
          }
        }
      }
    },
  );

  it("denies every permission to a role without grants", async () => {
    for (const resource of TEST_RESOURCES) {
      for (const action of TEST_ACTIONS) {
        const result = await getPermissionForUser(
          fixture.users.nobody.user_id,
          resource as PermissionResource,
          action as PermissionAction,
        );

        expect(result.allowed).toBe(false);
      }
    }
  });

  it("denies invalid, missing and inactive accounts", async () => {
    for (const userId of [0, -1, 999_999]) {
      const result = await getPermissionForUser(userId, "Lease", "Read");
      expect(result.allowed).toBe(false);
    }

    const inactive = await getPermissionForUser(
      fixture.users.inactiveTenant.user_id,
      "Lease",
      "Read",
    );
    expect(inactive.allowed).toBe(false);
  });

  it("denies Own scope when the account has no linked record", async () => {
    const unlinked = await prisma.userAccount.create({
      data: {
        username: "unlinked_tenant",
        role_id: fixture.roles.Tenant.role_id,
        password_hash: TEST_PASSWORD_HASH,
      },
      select: { user_id: true },
    });

    const result = await getPermissionForUser(
      unlinked.user_id,
      "Lease",
      "Read",
    );

    expect(result.allowed).toBe(false);
    expect(result.where).toBeNull();
  });

  it("lets All win when a role also has an Own grant", async () => {
    await addRolePermission(fixture, "Admin", {
      resource: "Property",
      action: "Read",
      scope: "Own",
    });

    const result = await getPermissionForUser(
      fixture.users.admin.user_id,
      "Property",
      "Read",
    );

    expect(result.allowed).toBe(true);
    expect(result.scope).toBe("All");
    expect(result.where).toBeNull();
  });

  it("reads grants from the database again after a role changes", async () => {
    const agent = fixture.users.agent1.user_id;
    const leaseRead = {
      resource: "Lease" as const,
      action: "Read" as const,
      scope: "Own" as const,
    };

    expect(
      (await getPermissionForUser(agent, "Lease", "Read")).allowed,
    ).toBe(true);

    await removeRolePermission(fixture, "Agent", leaseRead);
    expect(
      (await getPermissionForUser(agent, "Lease", "Read")).allowed,
    ).toBe(false);

    await addRolePermission(fixture, "Agent", leaseRead);
    expect(
      (await getPermissionForUser(agent, "Lease", "Read")).allowed,
    ).toBe(true);
  });
});

describe("Own-scope filters", () => {
  async function leaseIds(userId: number): Promise<number[]> {
    const permission = await getPermissionForUser(userId, "Lease", "Read");

    expect(permission.allowed).toBe(true);

    const rows = await prisma.lease.findMany({
      where: permission.where ?? {},
      select: { lease_id: true },
      orderBy: { lease_id: "asc" },
    });

    return rows.map((row) => row.lease_id);
  }

  async function paymentIds(userId: number): Promise<number[]> {
    const permission = await getPermissionForUser(userId, "Payment", "Read");

    expect(permission.allowed).toBe(true);

    const rows = await prisma.payment.findMany({
      where: permission.where ?? {},
      select: { payment_id: true },
      orderBy: { payment_id: "asc" },
    });

    return rows.map((row) => row.payment_id);
  }

  it("Agent Lease and Payment filters follow the linked agent", async () => {
    const userId = fixture.users.agent1.user_id;
    const permission = await getPermissionForUser(userId, "Lease", "Read");

    expect(permission.scope).toBe("Own");
    expect(permission.agentId).toBe(fixture.agents.a1.agent_id);
    expect(await leaseIds(userId)).toEqual([
      fixture.leases.l1.lease_id,
      fixture.leases.l3.lease_id,
    ]);
    expect(await paymentIds(userId)).toEqual([fixture.payments.pay1.payment_id]);
  });

  it("Owner filters follow the linked owner and the owner's properties", async () => {
    const userId = fixture.users.owner1.user_id;
    const [ownerPermission, propertyPermission, leasePermission, paymentPermission] =
      await Promise.all([
        getPermissionForUser(userId, "Owner", "Read"),
        getPermissionForUser(userId, "Property", "Read"),
        getPermissionForUser(userId, "Lease", "Read"),
        getPermissionForUser(userId, "Payment", "Read"),
      ]);

    expect(ownerPermission.ownerId).toBe(fixture.owners.o1.owner_id);
    expect(propertyPermission.scope).toBe("Own");
    expect(leasePermission.scope).toBe("Own");
    expect(paymentPermission.scope).toBe("Own");

    const owners = await prisma.owner.findMany({
      where: ownerPermission.where ?? {},
      select: { owner_id: true },
    });
    const properties = await prisma.property.findMany({
      where: propertyPermission.where ?? {},
      select: { property_id: true },
      orderBy: { property_id: "asc" },
    });

    expect(owners.map((owner) => owner.owner_id)).toEqual([
      fixture.owners.o1.owner_id,
    ]);
    expect(properties.map((property) => property.property_id)).toEqual([
      fixture.properties.p1.property_id,
      fixture.properties.p3.property_id,
    ]);
    expect(await leaseIds(userId)).toEqual([
      fixture.leases.l1.lease_id,
      fixture.leases.l3.lease_id,
    ]);
    expect(await paymentIds(userId)).toEqual([fixture.payments.pay1.payment_id]);
  });

  it("Tenant filters follow the linked tenant", async () => {
    const userId = fixture.users.tenant1.user_id;
    const tenantPermission = await getPermissionForUser(
      userId,
      "Tenant",
      "Read",
    );

    expect(tenantPermission.scope).toBe("Own");
    expect(tenantPermission.tenantId).toBe(fixture.tenants.t1.tenant_id);

    const tenants = await prisma.tenant.findMany({
      where: tenantPermission.where ?? {},
      select: { tenant_id: true },
    });

    expect(tenants.map((tenant) => tenant.tenant_id)).toEqual([
      fixture.tenants.t1.tenant_id,
    ]);
    expect(await leaseIds(userId)).toEqual([
      fixture.leases.l1.lease_id,
      fixture.leases.l3.lease_id,
    ]);
    expect(await paymentIds(userId)).toEqual([fixture.payments.pay1.payment_id]);
  });
});
