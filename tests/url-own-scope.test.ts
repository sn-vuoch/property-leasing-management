import { beforeEach, describe, expect, it } from "vitest";

import EditLeasePage from "@/app/(protected)/leases/[id]/edit/page";
import TerminateLeasePage from "@/app/(protected)/leases/[id]/terminate/page";
import EditPaymentPage from "@/app/(protected)/payments/[id]/edit/page";
import EditPropertyPage from "@/app/(protected)/properties/[id]/edit/page";

import { NotFoundError } from "./mocks/next-navigation";
import {
  addRolePermission,
  seedBaseFixture,
  type TestFixture,
} from "./support/fixture";
import { isAccessDenied, pageText } from "./support/pages";
import { signInAs } from "./support/session";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
});

function leaseEdit(id: number) {
  return EditLeasePage({ params: Promise.resolve({ id: String(id) }) });
}

function paymentEdit(id: number) {
  return EditPaymentPage({ params: Promise.resolve({ id: String(id) }) });
}

function propertyEdit(id: number) {
  return EditPropertyPage({ params: Promise.resolve({ id: String(id) }) });
}

function leaseTerminate(id: number) {
  return TerminateLeasePage({ params: Promise.resolve({ id: String(id) }) });
}

describe("Own-scope enforcement when an ID changes in the URL", () => {
  it("Agent can open their own lease, payment and terminate pages, but not another agent's", async () => {
    signInAs(fixture.users.agent1);

    const ownLease = await leaseEdit(fixture.leases.l1.lease_id);
    expect(isAccessDenied(ownLease)).toBe(false);
    expect(pageText(ownLease)).toMatch(
      new RegExp(`lease #\\s*${fixture.leases.l1.lease_id}\\b`),
    );
    await expect(
      leaseEdit(fixture.leases.l2.lease_id),
    ).rejects.toBeInstanceOf(NotFoundError);

    const ownPayment = await paymentEdit(fixture.payments.pay1.payment_id);
    expect(isAccessDenied(ownPayment)).toBe(false);
    expect(pageText(ownPayment)).toMatch(
      new RegExp(`payment #\\s*${fixture.payments.pay1.payment_id}\\b`),
    );
    await expect(
      paymentEdit(fixture.payments.pay2.payment_id),
    ).rejects.toBeInstanceOf(NotFoundError);

    const ownTerminate = await leaseTerminate(fixture.leases.l1.lease_id);
    expect(isAccessDenied(ownTerminate)).toBe(false);
    await expect(
      leaseTerminate(fixture.leases.l2.lease_id),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("Tenant cannot open another tenant's lease or payment after receiving Update-Own grants", async () => {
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
    await addRolePermission(fixture, "Tenant", {
      resource: "Payment",
      action: "Update",
      scope: "Own",
    });
    signInAs(fixture.users.tenant1);

    const ownLease = await leaseEdit(fixture.leases.l1.lease_id);
    expect(isAccessDenied(ownLease)).toBe(false);
    expect(pageText(ownLease)).toMatch(
      new RegExp(`lease #\\s*${fixture.leases.l1.lease_id}\\b`),
    );
    await expect(
      leaseEdit(fixture.leases.l2.lease_id),
    ).rejects.toBeInstanceOf(NotFoundError);

    const ownPayment = await paymentEdit(fixture.payments.pay1.payment_id);
    expect(isAccessDenied(ownPayment)).toBe(false);
    expect(pageText(ownPayment)).toMatch(
      new RegExp(`payment #\\s*${fixture.payments.pay1.payment_id}\\b`),
    );
    await expect(
      paymentEdit(fixture.payments.pay2.payment_id),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("Owner can open their own property edit page but not another owner's", async () => {
    await addRolePermission(fixture, "Owner", {
      resource: "Property",
      action: "Update",
      scope: "Own",
    });
    signInAs(fixture.users.owner1);

    const own = await propertyEdit(fixture.properties.p1.property_id);
    expect(isAccessDenied(own)).toBe(false);
    expect(pageText(own)).toContain(fixture.properties.p1.property_code);

    await expect(
      propertyEdit(fixture.properties.p2.property_id),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
