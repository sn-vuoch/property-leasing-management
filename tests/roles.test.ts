import { beforeEach, describe, expect, it } from "vitest";

import * as leaseActions from "@/app/(protected)/leases/actions";
import * as paymentActions from "@/app/(protected)/payments/actions";
import * as propertyActions from "@/app/(protected)/properties/actions";
import * as tenantActions from "@/app/(protected)/tenants/actions";
import * as userActions from "@/app/(protected)/users/actions";
import { prisma } from "@/lib/prisma";

import { invokeServerAction, makeFormData } from "./support/actions";
import {
  addRolePermission,
  dateOnly,
  seedBaseFixture,
  type TestFixture,
} from "./support/fixture";
import { signInAs } from "./support/session";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
});

describe("Agent", () => {
  it("can create and update tenants but cannot delete them", async () => {
    signInAs(fixture.users.agent1);

    const created = await invokeServerAction(() =>
      tenantActions.createTenant(
        null,
        makeFormData({
          full_name: "Agent Created Tenant",
          national_id: "AGENT-ID-1",
          phone: "077 000 001",
          email: "agent.tenant@example.test",
        }),
      ),
    );
    expect(created.redirectedTo).toBe("/tenants");
    const tenant = await prisma.tenant.findUniqueOrThrow({
      where: { national_id: "AGENT-ID-1" },
    });

    const updated = await invokeServerAction(() =>
      tenantActions.updateTenant(
        tenant.tenant_id,
        null,
        makeFormData({
          full_name: "Agent Updated Tenant",
          national_id: "AGENT-ID-1",
          phone: "077 000 001",
          email: "agent.tenant@example.test",
        }),
      ),
    );
    expect(updated.redirectedTo).toBe("/tenants");

    const removed = await invokeServerAction(() =>
      tenantActions.deleteTenant(tenant.tenant_id, null, new FormData()),
    );
    expect(removed.redirectedTo).toBeNull();
    expect(removed.state?.formError).toContain("permission");
    expect(
      await prisma.tenant.findUnique({ where: { tenant_id: tenant.tenant_id } }),
    ).not.toBeNull();
  });

  it("has the agent id forced on lease creation and can update and activate only their own lease", async () => {
    signInAs(fixture.users.agent1);

    const createdLease = await invokeServerAction(() =>
      leaseActions.createLease(
        null,
        makeFormData({
          property_id: String(fixture.properties.p5.property_id),
          tenant_id: String(fixture.tenants.t4.tenant_id),
          agent_id: String(fixture.agents.a2.agent_id),
          start_date: "2028-07-01",
          end_date: "2028-12-31",
          rent_amount: "600.00",
          deposit_amount: "1200.00",
        }),
      ),
    );
    expect(createdLease.redirectedTo).toBe("/leases");

    const lease = await prisma.lease.findFirstOrThrow({
      where: {
        property_id: fixture.properties.p5.property_id,
        start_date: dateOnly("2028-07-01"),
      },
    });
    expect(lease.agent_id).toBe(fixture.agents.a1.agent_id);

    const ownUpdate = await invokeServerAction(() =>
      leaseActions.updateLease(
        fixture.leases.l3.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p3.property_id),
          tenant_id: String(fixture.tenants.t1.tenant_id),
          agent_id: String(fixture.agents.a2.agent_id),
          start_date: "2027-01-01",
          end_date: "2027-06-30",
          rent_amount: "650.00",
          deposit_amount: "1000.00",
        }),
      ),
    );
    expect(ownUpdate.redirectedTo).toBe("/leases");
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: fixture.leases.l3.lease_id },
        })
      ).agent_id,
    ).toBe(fixture.agents.a1.agent_id);

    const ownActivation = await invokeServerAction(() =>
      leaseActions.activateLease(
        fixture.leases.l3.lease_id,
        null,
        new FormData(),
      ),
    );
    expect(ownActivation.redirectedTo).toBe("/leases");

    const before = await prisma.lease.findUniqueOrThrow({
      where: { lease_id: fixture.leases.l4.lease_id },
    });
    const otherUpdate = await invokeServerAction(() =>
      leaseActions.updateLease(
        fixture.leases.l4.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p4.property_id),
          tenant_id: String(fixture.tenants.t2.tenant_id),
          agent_id: String(fixture.agents.a1.agent_id),
          start_date: "2027-02-01",
          end_date: "2027-05-31",
          rent_amount: "700.00",
          deposit_amount: "1000.00",
        }),
      ),
    );
    expect(otherUpdate.redirectedTo).toBeNull();
    expect(otherUpdate.state?.formError).toContain("not found");

    const otherActivation = await invokeServerAction(() =>
      leaseActions.activateLease(
        fixture.leases.l4.lease_id,
        null,
        new FormData(),
      ),
    );
    expect(otherActivation.redirectedTo).toBeNull();

    const after = await prisma.lease.findUniqueOrThrow({
      where: { lease_id: fixture.leases.l4.lease_id },
    });
    expect(after.start_date).toEqual(before.start_date);
    expect(after.end_date).toEqual(before.end_date);
    expect(after.rent_amount?.toFixed(2)).toBe(before.rent_amount?.toFixed(2));
    expect(after.lease_status).toBe("Pending");
  });

  it("can add a payment only for their own lease and cannot edit another agent's payment", async () => {
    signInAs(fixture.users.agent1);
    const paymentCount = await prisma.payment.count();

    const ownPayment = await invokeServerAction(() =>
      paymentActions.createPayment(
        null,
        makeFormData({
          lease_id: String(fixture.leases.l1.lease_id),
          payment_date: "2026-03-01",
          amount: "60.00",
          rent_month: "2026-03",
          payment_method: "Cash",
        }),
      ),
    );
    expect(ownPayment.redirectedTo).toBe("/payments");
    expect(await prisma.payment.count()).toBe(paymentCount + 1);

    const beforeOtherLeaseAttempt = await prisma.payment.count();
    const otherLease = await invokeServerAction(() =>
      paymentActions.createPayment(
        null,
        makeFormData({
          lease_id: String(fixture.leases.l4.lease_id),
          payment_date: "2026-03-01",
          amount: "60.00",
          rent_month: "2026-03",
          payment_method: "Cash",
        }),
      ),
    );
    expect(otherLease.redirectedTo).toBeNull();
    expect(otherLease.state?.fieldErrors?.lease_id).toBeTruthy();
    expect(await prisma.payment.count()).toBe(beforeOtherLeaseAttempt);

    const otherPayment = await invokeServerAction(() =>
      paymentActions.updatePayment(
        fixture.payments.pay2.payment_id,
        null,
        makeFormData({
          lease_id: String(fixture.leases.l2.lease_id),
          payment_date: "2026-01-09",
          amount: "250.00",
          rent_month: "2026-01",
          payment_method: "Cash",
        }),
      ),
    );
    expect(otherPayment.redirectedTo).toBeNull();
    expect(
      (
        await prisma.payment.findUniqueOrThrow({
          where: { payment_id: fixture.payments.pay2.payment_id },
        })
      ).amount?.toFixed(2),
    ).toBe("200.00");
  });
});

describe("Owner", () => {
  it("forces ownership on Property Create/Update with Own scope and refuses another owner's property", async () => {
    await addRolePermission(fixture, "Owner", {
      resource: "Property",
      action: "Create",
      scope: "Own",
    });
    await addRolePermission(fixture, "Owner", {
      resource: "Property",
      action: "Update",
      scope: "Own",
    });
    signInAs(fixture.users.owner1);

    const created = await invokeServerAction(() =>
      propertyActions.createProperty(
        null,
        makeFormData({
          property_code: "OWN-NEW",
          owner_id: String(fixture.owners.o2.owner_id),
          type_id: String(fixture.propertyTypes.condo.type_id),
          address: "Own New Street",
          city: "Test City",
          bedrooms: "1",
          area_sqm: "40.00",
          listed_rent: "400.00",
          property_status: "Available",
        }),
      ),
    );
    expect(created.redirectedTo).toBe("/properties");
    const property = await prisma.property.findUniqueOrThrow({
      where: { property_code: "OWN-NEW" },
    });
    expect(property.owner_id).toBe(fixture.owners.o1.owner_id);

    const ownUpdate = await invokeServerAction(() =>
      propertyActions.updateProperty(
        fixture.properties.p1.property_id,
        null,
        makeFormData({
          property_code: "OWN-001",
          owner_id: String(fixture.owners.o2.owner_id),
          type_id: String(fixture.propertyTypes.condo.type_id),
          address: "1 Owner Updated Street",
          city: "Test City",
          bedrooms: "2",
          area_sqm: "82.00",
          listed_rent: "520.00",
          property_status: "Available",
        }),
      ),
    );
    expect(ownUpdate.redirectedTo).toBe("/properties");
    const updated = await prisma.property.findUniqueOrThrow({
      where: { property_id: fixture.properties.p1.property_id },
    });
    expect(updated.owner_id).toBe(fixture.owners.o1.owner_id);
    expect(updated.city).toBe("Test City");

    const otherUpdate = await invokeServerAction(() =>
      propertyActions.updateProperty(
        fixture.properties.p2.property_id,
        null,
        makeFormData({
          property_code: "OTH-002",
          owner_id: String(fixture.owners.o1.owner_id),
          type_id: String(fixture.propertyTypes.house.type_id),
          address: "2 Attempted Street",
          city: "Attempted City",
          bedrooms: "3",
          area_sqm: "100.00",
          listed_rent: "700.00",
          property_status: "Available",
        }),
      ),
    );
    expect(otherUpdate.redirectedTo).toBeNull();
    expect(otherUpdate.state?.formError).toContain("not found");
    expect(
      (
        await prisma.property.findUniqueOrThrow({
          where: { property_id: fixture.properties.p2.property_id },
        })
      ).city,
    ).toBe("Test City");
  });
});

describe("Tenant", () => {
  it("cannot update a lease until an Own grant is added, then can update only their own lease", async () => {
    signInAs(fixture.users.tenant1);

    const withoutGrant = await invokeServerAction(() =>
      leaseActions.updateLease(
        fixture.leases.l1.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p1.property_id),
          tenant_id: String(fixture.tenants.t1.tenant_id),
          agent_id: String(fixture.agents.a1.agent_id),
          start_date: "2026-01-01",
          end_date: "2026-11-30",
          rent_amount: "500.00",
          deposit_amount: "1000.00",
        }),
      ),
    );
    expect(withoutGrant.state?.formError).toContain("permission");

    await addRolePermission(fixture, "Tenant", {
      resource: "Lease",
      action: "Update",
      scope: "Own",
    });
    await addRolePermission(fixture, "Tenant", {
      resource: "Property",
      action: "Read",
      scope: "All",
    });
    await addRolePermission(fixture, "Tenant", {
      resource: "Agent",
      action: "Read",
      scope: "All",
    });

    const otherUpdate = await invokeServerAction(() =>
      leaseActions.updateLease(
        fixture.leases.l2.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p2.property_id),
          tenant_id: String(fixture.tenants.t1.tenant_id),
          agent_id: String(fixture.agents.a1.agent_id),
          start_date: "2026-01-01",
          end_date: "2026-11-30",
          rent_amount: "500.00",
          deposit_amount: "1000.00",
        }),
      ),
    );
    expect(otherUpdate.redirectedTo).toBeNull();
    expect(otherUpdate.state?.formError).toContain("not found");

    const ownUpdate = await invokeServerAction(() =>
      leaseActions.updateLease(
        fixture.leases.l1.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p1.property_id),
          tenant_id: String(fixture.tenants.t2.tenant_id),
          agent_id: String(fixture.agents.a1.agent_id),
          start_date: "2026-01-01",
          end_date: "2026-11-30",
          rent_amount: "510.00",
          deposit_amount: "1000.00",
        }),
      ),
    );
    expect(ownUpdate.redirectedTo).toBe("/leases");
    const ownLease = await prisma.lease.findUniqueOrThrow({
      where: { lease_id: fixture.leases.l1.lease_id },
    });
    expect(ownLease.rent_amount?.toFixed(2)).toBe("510.00");
    expect(ownLease.tenant_id).toBe(fixture.tenants.t1.tenant_id);
    expect(ownLease.start_date.toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(ownLease.end_date.toISOString().slice(0, 10)).toBe("2026-11-30");
  });
});

describe("account deactivation", () => {
  it("blocks a deactivated user's still-present session on the next action", async () => {
    signInAs(fixture.users.admin);
    const deactivated = await invokeServerAction(() =>
      userActions.deactivateUser(
        fixture.users.agent1.user_id,
        null,
        new FormData(),
      ),
    );
    expect(deactivated.redirectedTo).toBe("/users");

    signInAs(fixture.users.agent1);
    const attempt = await invokeServerAction(() =>
      tenantActions.createTenant(
        null,
        makeFormData({
          full_name: "Blocked Tenant",
          national_id: "BLOCKED-ID",
          phone: "099 000 001",
          email: "blocked@example.test",
        }),
      ),
    );

    expect(attempt.redirectedTo).toBeNull();
    expect(attempt.state?.formError).toContain("permission");
    expect(
      await prisma.tenant.count({ where: { national_id: "BLOCKED-ID" } }),
    ).toBe(0);
  });
});
