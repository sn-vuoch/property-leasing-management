import { beforeEach, describe, expect, it } from "vitest";

import { updateTenant } from "@/app/(protected)/tenants/actions";
import { prisma } from "@/lib/prisma";

import {
  type ActionCase,
  buildActionCases,
  listProtectedActionExports,
  requiredPermissionForActionCase,
} from "./support/action-cases";
import { invokeServerAction, makeFormData } from "./support/actions";
import {
  addRolePermission,
  type TestFixture,
  seedBaseFixture,
} from "./support/fixture";
import { signInAs } from "./support/session";

let fixture: TestFixture;
let cases: ActionCase[];

const protectedActionIds = listProtectedActionExports().sort();

beforeEach(async () => {
  fixture = await seedBaseFixture();
  cases = buildActionCases(fixture);
});

async function tableCounts(): Promise<number[]> {
  const counts = await Promise.all([
    prisma.propertyType.count(),
    prisma.owner.count(),
    prisma.property.count(),
    prisma.tenant.count(),
    prisma.agent.count(),
    prisma.lease.count(),
    prisma.payment.count(),
    prisma.role.count(),
    prisma.permission.count(),
    prisma.rolePermission.count(),
    prisma.userAccount.count(),
  ]);

  return counts;
}

function findCase(id: string): ActionCase {
  const actionCase = cases.find((candidate) => candidate.id === id);

  if (!actionCase) {
    throw new Error(`No authorization case exists for ${id}.`);
  }

  return actionCase;
}

describe("every protected server action", () => {
  it("has an authorization case in the action table", () => {
    expect(cases.map((actionCase) => actionCase.id).sort()).toEqual(
      protectedActionIds,
    );
  });

  it.each(protectedActionIds)(
    "%s denies no session, denies a no-permission user and succeeds for Admin",
    async (id) => {
      const actionCase = findCase(id);

      const before = await tableCounts();
      const unauthenticated = await invokeServerAction(actionCase.run);

      expect(unauthenticated.redirectedTo).toBeNull();
      expect(unauthenticated.state?.formError).toBeTruthy();
      expect(await tableCounts()).toEqual(before);

      signInAs(fixture.users.nobody);
      const forbidden = await invokeServerAction(actionCase.run);

      expect(forbidden.redirectedTo).toBeNull();
      expect(forbidden.state?.formError).toBeTruthy();
      expect(await tableCounts()).toEqual(before);

      signInAs(fixture.users.admin);
      const allowed = await invokeServerAction(actionCase.run);

      expect(allowed.redirectedTo).not.toBeNull();
    },
  );

  it.each(protectedActionIds)(
    "%s is denied when every permission except its required permission is granted",
    async (id) => {
      const actionCase = findCase(id);
      const required = requiredPermissionForActionCase(id);
      const allOtherPermissions = await prisma.permission.findMany({
        where: {
          NOT: {
            resource: required.resource,
            action: required.action,
          },
        },
        select: { permission_id: true },
      });

      // Give the existing no-permission account every other possible grant.
      // Linking it to an agent also lets an accidentally requested Own-scope
      // Agent permission resolve, so the test observes a real bypass if the
      // action checks the wrong permission.
      await prisma.rolePermission.createMany({
        data: allOtherPermissions.map((permission) => ({
          role_id: fixture.roles.NoAccess.role_id,
          permission_id: permission.permission_id,
        })),
      });
      await prisma.userAccount.update({
        where: { user_id: fixture.users.nobody.user_id },
        data: { agent_id: fixture.agents.a3.agent_id },
      });
      signInAs(fixture.users.nobody);

      const before = await tableCounts();
      const outcome = await invokeServerAction(actionCase.run);

      expect(outcome.redirectedTo).toBeNull();
      expect(outcome.state?.formError).toBeTruthy();
      expect(await tableCounts()).toEqual(before);
    },
  );
});

describe("role-specific action boundaries", () => {
  it("does not let an Agent delete their own lease or payment", async () => {
    signInAs(fixture.users.agent1);

    const lease = await invokeServerAction(() =>
      findCase("leases.deleteLease").run(),
    );
    const payment = await invokeServerAction(() =>
      findCase("payments.deletePayment").run(),
    );

    expect(lease.state?.formError).toContain("permission");
    expect(payment.state?.formError).toContain("permission");
    expect(
      await prisma.lease.findUnique({
        where: { lease_id: fixture.leases.l1.lease_id },
      }),
    ).not.toBeNull();
    expect(
      await prisma.payment.findUnique({
        where: { payment_id: fixture.payments.pay1.payment_id },
      }),
    ).not.toBeNull();
  });

  it("denies Owner and Tenant writes that the default matrix does not grant", async () => {
    signInAs(fixture.users.owner1);
    const propertyCreate = await invokeServerAction(() =>
      findCase("properties.createProperty").run(),
    );
    expect(propertyCreate.state?.formError).toContain("permission");

    signInAs(fixture.users.tenant1);
    const leaseUpdate = await invokeServerAction(() =>
      findCase("leases.updateLease").run(),
    );
    expect(leaseUpdate.state?.formError).toContain("permission");

    expect(
      await prisma.property.count({
        where: { property_code: "NEW-008" },
      }),
    ).toBe(0);
  });

  it("immediately honors a newly granted custom permission", async () => {
    const tenantUpdateOwn = {
      resource: "Tenant" as const,
      action: "Update" as const,
      scope: "Own" as const,
    };

    signInAs(fixture.users.tenant1);
    const beforeGrant = await invokeServerAction(() =>
      findCase("tenants.updateTenant").run(),
    );
    expect(beforeGrant.state?.formError).toContain("permission");

    await addRolePermission(fixture, "Tenant", tenantUpdateOwn);
    const afterGrant = await invokeServerAction(() =>
      findCase("tenants.updateTenant").run(),
    );

    // The action table's update input targets another tenant, so the grant
    // allows the action but the Own filter must still refuse the record.
    expect(afterGrant.redirectedTo).toBeNull();
    expect(afterGrant.state?.formError).toContain("not found");

    const ownTenant = await invokeServerAction(() =>
      updateTenant(
        fixture.tenants.t1.tenant_id,
        null,
        makeFormData({
          full_name: "Tenant One Updated",
          national_id: "TEST-ID-1",
          phone: "020 000 001",
          email: "tenant.one@example.test",
        }),
      ),
    );

    expect(ownTenant.redirectedTo).toBe("/tenants");
    expect(
      (await prisma.tenant.findUnique({
        where: { tenant_id: fixture.tenants.t1.tenant_id },
      }))?.full_name,
    ).toBe("Tenant One Updated");
  });
});
