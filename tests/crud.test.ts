import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";

import * as agentActions from "@/app/(protected)/agents/actions";
import * as leaseActions from "@/app/(protected)/leases/actions";
import * as ownerActions from "@/app/(protected)/owners/actions";
import * as paymentActions from "@/app/(protected)/payments/actions";
import * as propertyActions from "@/app/(protected)/properties/actions";
import * as propertyTypeActions from "@/app/(protected)/property-types/actions";
import * as rolePermissionActions from "@/app/(protected)/roles/[id]/permissions/actions";
import * as roleActions from "@/app/(protected)/roles/actions";
import * as tenantActions from "@/app/(protected)/tenants/actions";
import * as userActions from "@/app/(protected)/users/actions";
import type { FormState } from "@/lib/form-state";
import { prisma } from "@/lib/prisma";

import { invokeServerAction, makeFormData } from "./support/actions";
import {
  dateOnly,
  permissionKey,
  seedBaseFixture,
  TEST_PASSWORD,
  type TestFixture,
} from "./support/fixture";
import { signInAs } from "./support/session";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
  signInAs(fixture.users.admin);
});

async function expectRedirect(
  call: () => Promise<FormState>,
  destination: string,
) {
  const outcome = await invokeServerAction(call);

  expect(outcome.redirectedTo).toBe(destination);
  return outcome;
}

describe("CRUD through server actions", () => {
  it("creates, updates and deletes a property type", async () => {
    await expectRedirect(
      () =>
        propertyTypeActions.createPropertyType(
          null,
          makeFormData({ type_name: "Townhouse", description: "Initial" }),
        ),
      "/property-types",
    );

    const created = await prisma.propertyType.findUniqueOrThrow({
      where: { type_name: "Townhouse" },
    });
    expect(created.description).toBe("Initial");

    await expectRedirect(
      () =>
        propertyTypeActions.updatePropertyType(
          created.type_id,
          null,
          makeFormData({ type_name: "Townhouse", description: "Updated" }),
        ),
      "/property-types",
    );
    expect(
      (
        await prisma.propertyType.findUniqueOrThrow({
          where: { type_id: created.type_id },
        })
      ).description,
    ).toBe("Updated");

    await expectRedirect(
      () =>
        propertyTypeActions.deletePropertyType(
          created.type_id,
          null,
          new FormData(),
        ),
      "/property-types",
    );
    expect(
      await prisma.propertyType.findUnique({
        where: { type_id: created.type_id },
      }),
    ).toBeNull();
  });

  it("creates, updates and deletes an owner", async () => {
    await expectRedirect(
      () =>
        ownerActions.createOwner(
          null,
          makeFormData({
            full_name: "CRUD Owner",
            phone: "070 000 001",
            email: "crud.owner@example.test",
            address: "CRUD Street",
          }),
        ),
      "/owners",
    );
    const created = await prisma.owner.findUniqueOrThrow({
      where: { email: "crud.owner@example.test" },
    });

    await expectRedirect(
      () =>
        ownerActions.updateOwner(
          created.owner_id,
          null,
          makeFormData({
            full_name: "CRUD Owner Updated",
            phone: "070 000 001",
            email: "crud.owner@example.test",
            address: "",
          }),
        ),
      "/owners",
    );
    expect(
      (
        await prisma.owner.findUniqueOrThrow({
          where: { owner_id: created.owner_id },
        })
      ).full_name,
    ).toBe("CRUD Owner Updated");

    await expectRedirect(
      () =>
        ownerActions.deleteOwner(created.owner_id, null, new FormData()),
      "/owners",
    );
    expect(
      await prisma.owner.findUnique({ where: { owner_id: created.owner_id } }),
    ).toBeNull();
  });

  it("creates, updates and deletes a tenant", async () => {
    await expectRedirect(
      () =>
        tenantActions.createTenant(
          null,
          makeFormData({
            full_name: "CRUD Tenant",
            national_id: "CRUD-ID-001",
            phone: "080 000 001",
            email: "crud.tenant@example.test",
          }),
        ),
      "/tenants",
    );
    const created = await prisma.tenant.findUniqueOrThrow({
      where: { national_id: "CRUD-ID-001" },
    });

    await expectRedirect(
      () =>
        tenantActions.updateTenant(
          created.tenant_id,
          null,
          makeFormData({
            full_name: "CRUD Tenant Updated",
            national_id: "CRUD-ID-001",
            phone: "080 000 001",
            email: "",
          }),
        ),
      "/tenants",
    );
    expect(
      (
        await prisma.tenant.findUniqueOrThrow({
          where: { tenant_id: created.tenant_id },
        })
      ).full_name,
    ).toBe("CRUD Tenant Updated");

    await expectRedirect(
      () =>
        tenantActions.deleteTenant(created.tenant_id, null, new FormData()),
      "/tenants",
    );
    expect(
      await prisma.tenant.findUnique({
        where: { tenant_id: created.tenant_id },
      }),
    ).toBeNull();
  });

  it("creates, updates and deletes an agent", async () => {
    await expectRedirect(
      () =>
        agentActions.createAgent(
          null,
          makeFormData({
            full_name: "CRUD Agent",
            phone: "090 000 001",
            email: "crud.agent@example.test",
            hire_date: "2024-03-01",
          }),
        ),
      "/agents",
    );
    const created = await prisma.agent.findUniqueOrThrow({
      where: { email: "crud.agent@example.test" },
    });

    await expectRedirect(
      () =>
        agentActions.updateAgent(
          created.agent_id,
          null,
          makeFormData({
            full_name: "CRUD Agent Updated",
            phone: "090 000 001",
            email: "crud.agent@example.test",
            hire_date: "2024-03-02",
          }),
        ),
      "/agents",
    );
    const updated = await prisma.agent.findUniqueOrThrow({
      where: { agent_id: created.agent_id },
    });
    expect(updated.full_name).toBe("CRUD Agent Updated");
    expect(updated.hire_date.toISOString().slice(0, 10)).toBe("2024-03-02");

    await expectRedirect(
      () => agentActions.deleteAgent(created.agent_id, null, new FormData()),
      "/agents",
    );
    expect(
      await prisma.agent.findUnique({
        where: { agent_id: created.agent_id },
      }),
    ).toBeNull();
  });

  it("creates, updates and deletes a property with its relationships", async () => {
    await expectRedirect(
      () =>
        propertyActions.createProperty(
          null,
          makeFormData({
            property_code: "CRUD-008",
            owner_id: String(fixture.owners.o3.owner_id),
            type_id: String(fixture.propertyTypes.house.type_id),
            address: "8 CRUD Street",
            city: "Test City",
            bedrooms: "4",
            area_sqm: "125.50",
            listed_rent: "750.00",
            property_status: "Available",
          }),
        ),
      "/properties",
    );
    const created = await prisma.property.findUniqueOrThrow({
      where: { property_code: "CRUD-008" },
    });
    expect(created.owner_id).toBe(fixture.owners.o3.owner_id);
    expect(created.type_id).toBe(fixture.propertyTypes.house.type_id);
    expect(created.area_sqm?.toFixed(2)).toBe("125.50");
    expect(created.bedrooms).toBe(4);

    await expectRedirect(
      () =>
        propertyActions.updateProperty(
          created.property_id,
          null,
          makeFormData({
            property_code: "CRUD-008",
            owner_id: String(fixture.owners.o3.owner_id),
            type_id: String(fixture.propertyTypes.condo.type_id),
            address: "8 Updated Street",
            city: "Updated City",
            bedrooms: "1",
            area_sqm: "50.00",
            listed_rent: "450.00",
            property_status: "Maintenance",
          }),
        ),
      "/properties",
    );
    const updated = await prisma.property.findUniqueOrThrow({
      where: { property_id: created.property_id },
    });
    expect(updated.city).toBe("Updated City");
    expect(updated.property_status).toBe("Maintenance");
    expect(updated.type_id).toBe(fixture.propertyTypes.condo.type_id);

    await expectRedirect(
      () =>
        propertyActions.deleteProperty(
          created.property_id,
          null,
          new FormData(),
        ),
      "/properties",
    );
    expect(
      await prisma.property.findUnique({
        where: { property_id: created.property_id },
      }),
    ).toBeNull();
  });

  it("creates, activates, terminates and deletes a lease", async () => {
    await expectRedirect(
      () =>
        leaseActions.createLease(
          null,
          makeFormData({
            property_id: String(fixture.properties.p5.property_id),
            tenant_id: String(fixture.tenants.t1.tenant_id),
            agent_id: String(fixture.agents.a1.agent_id),
            start_date: "2028-01-01",
            end_date: "2028-06-30",
            rent_amount: "600.00",
            deposit_amount: "1200.00",
          }),
        ),
      "/leases",
    );
    const created = await prisma.lease.findFirstOrThrow({
      where: {
        property_id: fixture.properties.p5.property_id,
        start_date: dateOnly("2028-01-01"),
      },
    });
    expect(created.lease_status).toBe("Pending");

    await expectRedirect(
      () =>
        leaseActions.activateLease(
          created.lease_id,
          null,
          new FormData(),
        ),
      "/leases",
    );
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: created.lease_id },
        })
      ).lease_status,
    ).toBe("Active");

    await expectRedirect(
      () =>
        leaseActions.terminateLease(
          created.lease_id,
          null,
          makeFormData({ termination_date: "2028-03-15" }),
        ),
      "/leases",
    );
    const terminated = await prisma.lease.findUniqueOrThrow({
      where: { lease_id: created.lease_id },
    });
    expect(terminated.lease_status).toBe("Terminated");
    expect(terminated.end_date.toISOString().slice(0, 10)).toBe("2028-03-15");

    await expectRedirect(
      () =>
        leaseActions.deleteLease(created.lease_id, null, new FormData()),
      "/leases",
    );
    expect(
      await prisma.lease.findUnique({ where: { lease_id: created.lease_id } }),
    ).toBeNull();
  });

  it("allows several partial payments for one lease and month", async () => {
    await expectRedirect(
      () =>
        paymentActions.createPayment(
          null,
          makeFormData({
            lease_id: String(fixture.leases.l1.lease_id),
            payment_date: "2026-02-10",
            amount: "120.00",
            rent_month: "2026-02",
            payment_method: "Cash",
          }),
        ),
      "/payments",
    );
    await expectRedirect(
      () =>
        paymentActions.createPayment(
          null,
          makeFormData({
            lease_id: String(fixture.leases.l1.lease_id),
            payment_date: "2026-02-11",
            amount: "80.00",
            rent_month: "2026-02",
            payment_method: "QR",
          }),
        ),
      "/payments",
    );

    const first = await prisma.payment.findFirstOrThrow({
      where: {
        lease_id: fixture.leases.l1.lease_id,
        payment_date: dateOnly("2026-02-10"),
      },
    });
    const second = await prisma.payment.findFirstOrThrow({
      where: {
        lease_id: fixture.leases.l1.lease_id,
        payment_date: dateOnly("2026-02-11"),
      },
    });
    expect(first.amount?.toFixed(2)).toBe("120.00");
    expect(second.amount?.toFixed(2)).toBe("80.00");
    expect(
      await prisma.payment.count({
        where: {
          lease_id: fixture.leases.l1.lease_id,
          rent_month: dateOnly("2026-02-01"),
        },
      }),
    ).toBe(2);

    await expectRedirect(
      () =>
        paymentActions.updatePayment(
          first.payment_id,
          null,
          makeFormData({
            lease_id: String(fixture.leases.l1.lease_id),
            payment_date: "2026-02-10",
            amount: "125.00",
            rent_month: "2026-02",
            payment_method: "Bank Transfer",
          }),
        ),
      "/payments",
    );
    expect(
      (
        await prisma.payment.findUniqueOrThrow({
          where: { payment_id: first.payment_id },
        })
      ).payment_method,
    ).toBe("Bank Transfer");

    await expectRedirect(
      () =>
        paymentActions.deletePayment(
          second.payment_id,
          null,
          new FormData(),
        ),
      "/payments",
    );
    expect(
      await prisma.payment.findUnique({
        where: { payment_id: second.payment_id },
      }),
    ).toBeNull();
  });

  it("creates, updates, deactivates and reactivates a user with hashed passwords", async () => {
    await expectRedirect(
      () =>
        userActions.createUser(
          null,
          makeFormData({
            username: "crud_user",
            role_id: String(fixture.roles.Tenant.role_id),
            owner_id: "",
            tenant_id: String(fixture.tenants.t4.tenant_id),
            agent_id: "",
            password: TEST_PASSWORD,
          }),
        ),
      "/users",
    );
    const created = await prisma.userAccount.findUniqueOrThrow({
      where: { username: "crud_user" },
    });
    expect(created.tenant_id).toBe(fixture.tenants.t4.tenant_id);
    expect(created.password_hash).not.toBe(TEST_PASSWORD);
    expect(await bcrypt.compare(TEST_PASSWORD, created.password_hash)).toBe(
      true,
    );

    const newPassword = "AnotherPass456!";
    await expectRedirect(
      () =>
        userActions.updateUser(
          created.user_id,
          null,
          makeFormData({
            username: "crud_user_renamed",
            role_id: String(fixture.roles.Agent.role_id),
            owner_id: "",
            tenant_id: "",
            agent_id: String(fixture.agents.a3.agent_id),
            password: newPassword,
          }),
        ),
      "/users",
    );
    const updated = await prisma.userAccount.findUniqueOrThrow({
      where: { user_id: created.user_id },
    });
    expect(updated.username).toBe("crud_user_renamed");
    expect(updated.agent_id).toBe(fixture.agents.a3.agent_id);
    expect(updated.tenant_id).toBeNull();
    expect(updated.role_id).toBe(fixture.roles.Agent.role_id);
    expect(updated.password_hash).not.toBe(newPassword);
    expect(await bcrypt.compare(newPassword, updated.password_hash)).toBe(
      true,
    );

    await expectRedirect(
      () =>
        userActions.deactivateUser(
          created.user_id,
          null,
          new FormData(),
        ),
      "/users",
    );
    expect(
      (
        await prisma.userAccount.findUniqueOrThrow({
          where: { user_id: created.user_id },
        })
      ).is_active,
    ).toBe(false);

    await expectRedirect(
      () =>
        userActions.activateUser(created.user_id, null, new FormData()),
      "/users",
    );
    expect(
      (
        await prisma.userAccount.findUniqueOrThrow({
          where: { user_id: created.user_id },
        })
      ).is_active,
    ).toBe(true);
  });

  it("creates, updates and deletes a role", async () => {
    await expectRedirect(
      () =>
        roleActions.createRole(null, makeFormData({ role_name: "Supervisor" })),
      "/roles",
    );
    const created = await prisma.role.findUniqueOrThrow({
      where: { role_name: "Supervisor" },
    });

    await expectRedirect(
      () =>
        roleActions.updateRole(
          created.role_id,
          null,
          makeFormData({ role_name: "Coordinator" }),
        ),
      "/roles",
    );
    expect(
      (
        await prisma.role.findUniqueOrThrow({
          where: { role_id: created.role_id },
        })
      ).role_name,
    ).toBe("Coordinator");

    await expectRedirect(
      () =>
        roleActions.deleteRole(created.role_id, null, new FormData()),
      "/roles",
    );
    expect(
      await prisma.role.findUnique({ where: { role_id: created.role_id } }),
    ).toBeNull();
  });

  it("adds and removes role permissions", async () => {
    const selectedKeys = [
      permissionKey({
        resource: "PropertyType",
        action: "Read",
        scope: "All",
      }),
      permissionKey({ resource: "Lease", action: "Read", scope: "Own" }),
    ];
    const selectedIds = selectedKeys.map((key) =>
      String(fixture.permissions.get(key)),
    );

    await expectRedirect(
      () =>
        rolePermissionActions.saveRolePermissions(
          fixture.roles.Empty.role_id,
          null,
          makeFormData({ permission_ids: selectedIds }),
        ),
      `/roles/${fixture.roles.Empty.role_id}/permissions`,
    );
    expect(
      await prisma.rolePermission.count({
        where: { role_id: fixture.roles.Empty.role_id },
      }),
    ).toBe(2);

    await expectRedirect(
      () =>
        rolePermissionActions.saveRolePermissions(
          fixture.roles.Empty.role_id,
          null,
          makeFormData({ permission_ids: selectedIds.slice(1) }),
        ),
      `/roles/${fixture.roles.Empty.role_id}/permissions`,
    );
    expect(
      await prisma.rolePermission.findMany({
        where: { role_id: fixture.roles.Empty.role_id },
        select: { permission_id: true },
      }),
    ).toEqual([{ permission_id: Number(selectedIds[1]) }]);
  });
});

describe("validation and referential protection", () => {
  it("rejects duplicate property types without changing the table", async () => {
    const outcome = await invokeServerAction(() =>
      propertyTypeActions.createPropertyType(
        null,
        makeFormData({ type_name: "Condo", description: "" }),
      ),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.fieldErrors?.type_name).toContain("already exists");
    expect(
      await prisma.propertyType.count({ where: { type_name: "Condo" } }),
    ).toBe(1);
  });

  it("rejects duplicate unique fields on update", async () => {
    const outcome = await invokeServerAction(() =>
      ownerActions.updateOwner(
        fixture.owners.o4.owner_id,
        null,
        makeFormData({
          full_name: "Owner Four",
          phone: "010 000 004",
          email: "owner.one@example.test",
          address: "",
        }),
      ),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.fieldErrors?.email).toContain("already exists");
    expect(
      (
        await prisma.owner.findUniqueOrThrow({
          where: { owner_id: fixture.owners.o4.owner_id },
        })
      ).email,
    ).toBe("owner.four@example.test");
  });

  it("prevents deleting every referenced record with a clear message", async () => {
    const before = {
      propertyTypes: await prisma.propertyType.count(),
      owners: await prisma.owner.count(),
      tenants: await prisma.tenant.count(),
      agents: await prisma.agent.count(),
      properties: await prisma.property.count(),
      roles: await prisma.role.count(),
      leases: await prisma.lease.count(),
    };
    const attempts = [
      {
        call: () =>
          propertyTypeActions.deletePropertyType(
            fixture.propertyTypes.condo.type_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          ownerActions.deleteOwner(
            fixture.owners.o1.owner_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          tenantActions.deleteTenant(
            fixture.tenants.t1.tenant_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          agentActions.deleteAgent(
            fixture.agents.a1.agent_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          propertyActions.deleteProperty(
            fixture.properties.p1.property_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          roleActions.deleteRole(
            fixture.roles.Agent.role_id,
            null,
            new FormData(),
          ),
        message: "Cannot delete",
      },
      {
        call: () =>
          leaseActions.deleteLease(
            fixture.leases.l1.lease_id,
            null,
            new FormData(),
          ),
        message: "Terminate the lease instead",
      },
    ];

    for (const attempt of attempts) {
      const outcome = await invokeServerAction(attempt.call);

      expect(outcome.redirectedTo).toBeNull();
      expect(outcome.state?.formError).toContain(attempt.message);
    }

    expect({
      propertyTypes: await prisma.propertyType.count(),
      owners: await prisma.owner.count(),
      tenants: await prisma.tenant.count(),
      agents: await prisma.agent.count(),
      properties: await prisma.property.count(),
      roles: await prisma.role.count(),
      leases: await prisma.lease.count(),
    }).toEqual(before);
  });

  it("does not let an Admin deactivate their own account", async () => {
    const outcome = await invokeServerAction(() =>
      userActions.deactivateUser(
        fixture.users.admin.user_id,
        null,
        new FormData(),
      ),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.formError).toContain("cannot deactivate your own");
    expect(
      (
        await prisma.userAccount.findUniqueOrThrow({
          where: { user_id: fixture.users.admin.user_id },
        })
      ).is_active,
    ).toBe(true);
  });
});
