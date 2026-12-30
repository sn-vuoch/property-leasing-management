import { beforeEach, describe, expect, it } from "vitest";

import * as leaseActions from "@/app/(protected)/leases/actions";
import { isLeaseOverlapError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";

import { invokeServerAction, makeFormData } from "./support/actions";
import {
  dateOnly,
  seedBaseFixture,
  type TestFixture,
} from "./support/fixture";
import { signInAs } from "./support/session";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
  signInAs(fixture.users.admin);
});

async function createLease(input: {
  propertyId: number;
  tenantId: number;
  agentId: number;
  start: string;
  end: string;
  status: "Active" | "Pending";
}) {
  return prisma.lease.create({
    data: {
      property_id: input.propertyId,
      tenant_id: input.tenantId,
      agent_id: input.agentId,
      start_date: dateOnly(input.start),
      end_date: dateOnly(input.end),
      rent_amount: "500.00",
      deposit_amount: "1000.00",
      lease_status: input.status,
    },
    select: { lease_id: true, lease_status: true, start_date: true, end_date: true },
  });
}

describe("the PostgreSQL Active-lease exclusion rule", () => {
  it("rejects overlapping Active dates, including a shared boundary day", async () => {
    await createLease({
      propertyId: fixture.properties.p5.property_id,
      tenantId: fixture.tenants.t1.tenant_id,
      agentId: fixture.agents.a1.agent_id,
      start: "2027-01-01",
      end: "2027-03-31",
      status: "Active",
    });

    let overlapError: unknown;

    try {
      await createLease({
        propertyId: fixture.properties.p5.property_id,
        tenantId: fixture.tenants.t2.tenant_id,
        agentId: fixture.agents.a2.agent_id,
        start: "2027-03-31",
        end: "2027-04-30",
        status: "Active",
      });
    } catch (error) {
      overlapError = error;
    }

    expect(overlapError).toBeDefined();
    expect(isLeaseOverlapError(overlapError)).toBe(true);
  });

  it("allows Active leases that start the day after another Active one ends", async () => {
    await createLease({
      propertyId: fixture.properties.p5.property_id,
      tenantId: fixture.tenants.t1.tenant_id,
      agentId: fixture.agents.a1.agent_id,
      start: "2027-01-01",
      end: "2027-03-31",
      status: "Active",
    });

    const adjacent = await createLease({
      propertyId: fixture.properties.p5.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2027-04-01",
      end: "2027-06-30",
      status: "Active",
    });

    expect(adjacent.lease_status).toBe("Active");
  });

  it("allows a Pending lease to overlap but rejects its Pending-to-Active transition", async () => {
    const pending = await createLease({
      propertyId: fixture.properties.p1.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2026-06-01",
      end: "2026-08-31",
      status: "Pending",
    });

    let transitionError: unknown;

    try {
      await prisma.lease.update({
        where: { lease_id: pending.lease_id },
        data: { lease_status: "Active" },
      });
    } catch (error) {
      transitionError = error;
    }

    expect(transitionError).toBeDefined();
    expect(isLeaseOverlapError(transitionError)).toBe(true);
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: pending.lease_id },
        })
      ).lease_status,
    ).toBe("Pending");
  });
});

describe("overlap feedback through the lease actions", () => {
  it("refuses activation with a friendly message and leaves the lease Pending", async () => {
    const pending = await createLease({
      propertyId: fixture.properties.p1.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2026-06-01",
      end: "2026-08-31",
      status: "Pending",
    });

    const outcome = await invokeServerAction(() =>
      leaseActions.activateLease(pending.lease_id, null, new FormData()),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.formError).toContain("already has an active lease");
    expect(outcome.state?.formError).toContain("overlapping dates");
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: pending.lease_id },
        })
      ).lease_status,
    ).toBe("Pending");
  });

  it("applies the same refusal to an Agent activating their own overlapping lease", async () => {
    await createLease({
      propertyId: fixture.properties.p3.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2027-01-01",
      end: "2027-02-28",
      status: "Active",
    });
    signInAs(fixture.users.agent1);

    const outcome = await invokeServerAction(() =>
      leaseActions.activateLease(
        fixture.leases.l3.lease_id,
        null,
        new FormData(),
      ),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.formError).toContain("overlapping dates");
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: fixture.leases.l3.lease_id },
        })
      ).lease_status,
    ).toBe("Pending");
  });

  it("refuses an Active-lease date edit that would overlap another Active lease", async () => {
    const first = await createLease({
      propertyId: fixture.properties.p5.property_id,
      tenantId: fixture.tenants.t1.tenant_id,
      agentId: fixture.agents.a1.agent_id,
      start: "2027-01-01",
      end: "2027-03-31",
      status: "Active",
    });
    await createLease({
      propertyId: fixture.properties.p5.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2027-04-01",
      end: "2027-06-30",
      status: "Active",
    });

    const outcome = await invokeServerAction(() =>
      leaseActions.updateLease(
        first.lease_id,
        null,
        makeFormData({
          property_id: String(fixture.properties.p5.property_id),
          tenant_id: String(fixture.tenants.t1.tenant_id),
          agent_id: String(fixture.agents.a1.agent_id),
          start_date: "2027-03-15",
          end_date: "2027-05-15",
          rent_amount: "500.00",
          deposit_amount: "1000.00",
        }),
      ),
    );

    expect(outcome.redirectedTo).toBeNull();
    expect(outcome.state?.formError).toContain("overlapping dates");

    const unchanged = await prisma.lease.findUniqueOrThrow({
      where: { lease_id: first.lease_id },
    });
    expect(unchanged.start_date.toISOString().slice(0, 10)).toBe("2027-01-01");
    expect(unchanged.end_date.toISOString().slice(0, 10)).toBe("2027-03-31");
    expect(unchanged.lease_status).toBe("Active");
  });

  it("allows activation on the day after the previous Active lease ends, and after early termination", async () => {
    const pending = await createLease({
      propertyId: fixture.properties.p1.property_id,
      tenantId: fixture.tenants.t2.tenant_id,
      agentId: fixture.agents.a2.agent_id,
      start: "2026-07-01",
      end: "2026-12-31",
      status: "Pending",
    });

    const blocked = await invokeServerAction(() =>
      leaseActions.activateLease(pending.lease_id, null, new FormData()),
    );
    expect(blocked.state?.formError).toContain("overlapping dates");

    const terminated = await invokeServerAction(() =>
      leaseActions.terminateLease(
        fixture.leases.l1.lease_id,
        null,
        makeFormData({ termination_date: "2026-06-30" }),
      ),
    );
    expect(terminated.redirectedTo).toBe("/leases");

    const activated = await invokeServerAction(() =>
      leaseActions.activateLease(pending.lease_id, null, new FormData()),
    );
    expect(activated.redirectedTo).toBe("/leases");
    expect(
      (
        await prisma.lease.findUniqueOrThrow({
          where: { lease_id: pending.lease_id },
        })
      ).lease_status,
    ).toBe("Active");
  });
});
