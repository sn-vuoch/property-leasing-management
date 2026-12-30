import { beforeEach, describe, expect, it } from "vitest";

import ProtectedLayout from "@/app/(protected)/layout";
import Home from "@/app/(protected)/page";
import AgentsPage from "@/app/(protected)/agents/page";
import LeasesPage from "@/app/(protected)/leases/page";
import OwnersPage from "@/app/(protected)/owners/page";
import PaymentsPage from "@/app/(protected)/payments/page";
import PropertiesPage from "@/app/(protected)/properties/page";
import PropertyTypesPage from "@/app/(protected)/property-types/page";
import RolesPage from "@/app/(protected)/roles/page";
import TenantsPage from "@/app/(protected)/tenants/page";
import UsersPage from "@/app/(protected)/users/page";
import NewAgentPage from "@/app/(protected)/agents/new/page";
import NewLeasePage from "@/app/(protected)/leases/new/page";
import NewOwnerPage from "@/app/(protected)/owners/new/page";
import NewPaymentPage from "@/app/(protected)/payments/new/page";
import NewPropertyPage from "@/app/(protected)/properties/new/page";
import NewPropertyTypePage from "@/app/(protected)/property-types/new/page";
import NewRolePage from "@/app/(protected)/roles/new/page";
import NewTenantPage from "@/app/(protected)/tenants/new/page";
import NewUserPage from "@/app/(protected)/users/new/page";
import EditAgentPage from "@/app/(protected)/agents/[id]/edit/page";
import EditLeasePage from "@/app/(protected)/leases/[id]/edit/page";
import TerminateLeasePage from "@/app/(protected)/leases/[id]/terminate/page";
import EditOwnerPage from "@/app/(protected)/owners/[id]/edit/page";
import EditPaymentPage from "@/app/(protected)/payments/[id]/edit/page";
import EditPropertyPage from "@/app/(protected)/properties/[id]/edit/page";
import EditPropertyTypePage from "@/app/(protected)/property-types/[id]/edit/page";
import EditRolePage from "@/app/(protected)/roles/[id]/edit/page";
import RolePermissionsPage from "@/app/(protected)/roles/[id]/permissions/page";
import EditTenantPage from "@/app/(protected)/tenants/[id]/edit/page";
import EditUserPage from "@/app/(protected)/users/[id]/edit/page";

import { RedirectError } from "./mocks/next-navigation";
import {
  addRolePermission,
  removeRolePermission,
  seedBaseFixture,
  type TestFixture,
  type TestUserKey,
} from "./support/fixture";
import { isAccessDenied, pageText } from "./support/pages";
import { resetTestSession, signInAs } from "./support/session";

let fixture: TestFixture;

beforeEach(async () => {
  fixture = await seedBaseFixture();
});

type Role = "Admin" | "Agent" | "Owner" | "Tenant" | "NoAccess";

const roleAccount: Record<Role, TestUserKey> = {
  Admin: "admin",
  Agent: "agent1",
  Owner: "owner1",
  Tenant: "tenant1",
  NoAccess: "nobody",
};

const listRoutes: Array<{
  label: string;
  page: () => Promise<unknown>;
  roles: Role[];
}> = [
  {
    label: "Properties",
    page: PropertiesPage,
    roles: ["Admin", "Agent", "Owner"],
  },
  {
    label: "Leases",
    page: LeasesPage,
    roles: ["Admin", "Agent", "Owner", "Tenant"],
  },
  {
    label: "Payments",
    page: PaymentsPage,
    roles: ["Admin", "Agent", "Owner", "Tenant"],
  },
  {
    label: "Property types",
    page: PropertyTypesPage,
    roles: ["Admin", "Agent", "Owner"],
  },
  {
    label: "Owners",
    page: OwnersPage,
    roles: ["Admin", "Agent", "Owner"],
  },
  {
    label: "Tenants",
    page: TenantsPage,
    roles: ["Admin", "Agent", "Tenant"],
  },
  { label: "Agents", page: AgentsPage, roles: ["Admin"] },
  { label: "Users", page: UsersPage, roles: ["Admin"] },
  { label: "Roles", page: RolesPage, roles: ["Admin"] },
];

function signInAsRole(role: Role): void {
  signInAs(fixture.users[roleAccount[role]]);
}

describe("list-page permissions", () => {
  for (const role of ["Admin", "Agent", "Owner", "Tenant", "NoAccess"] as Role[]) {
    it(`${role} can open exactly the list pages allowed by the matrix`, async () => {
      signInAsRole(role);

      for (const route of listRoutes) {
        const result = await route.page();
        const shouldAllow = route.roles.includes(role);

        expect(
          isAccessDenied(result),
          `${role} ${route.label}`,
        ).toBe(!shouldAllow);
      }
    });
  }
});

describe("list-page Own-scope filtering", () => {
  it("shows an Agent only their own leases and payments", async () => {
    signInAsRole("Agent");
    const leases = pageText(await LeasesPage());
    const payments = pageText(await PaymentsPage());

    expect(leases).toContain(fixture.properties.p1.property_code);
    expect(leases).toContain(fixture.properties.p3.property_code);
    expect(leases).not.toContain(fixture.properties.p2.property_code);
    expect(leases).not.toContain(fixture.properties.p4.property_code);
    expect(payments).toContain(fixture.properties.p1.property_code);
    expect(payments).not.toContain(fixture.properties.p2.property_code);
  });

  it("shows an Owner only their owner row, properties, leases and payments", async () => {
    signInAsRole("Owner");
    const owners = pageText(await OwnersPage());
    const properties = pageText(await PropertiesPage());
    const leases = pageText(await LeasesPage());
    const payments = pageText(await PaymentsPage());
    const types = pageText(await PropertyTypesPage());

    expect(owners).toContain("Owner One");
    expect(owners).not.toContain("Owner Two");
    expect(properties).toContain(fixture.properties.p1.property_code);
    expect(properties).toContain(fixture.properties.p3.property_code);
    expect(properties).not.toContain(fixture.properties.p2.property_code);
    expect(properties).not.toContain(fixture.properties.p4.property_code);
    expect(leases).not.toContain(fixture.properties.p2.property_code);
    expect(payments).toContain(fixture.properties.p1.property_code);
    expect(payments).not.toContain(fixture.properties.p2.property_code);
    expect(types).toContain("House");
  });

  it("shows a Tenant only their own tenant row, leases and payments", async () => {
    signInAsRole("Tenant");
    const tenants = pageText(await TenantsPage());
    const leases = pageText(await LeasesPage());
    const payments = pageText(await PaymentsPage());

    expect(tenants).toContain("Tenant One");
    expect(tenants).not.toContain("Tenant Two");
    expect(leases).toContain(fixture.properties.p1.property_code);
    expect(leases).toContain(fixture.properties.p3.property_code);
    expect(leases).not.toContain(fixture.properties.p2.property_code);
    expect(leases).not.toContain(fixture.properties.p4.property_code);
    expect(payments).toContain(fixture.properties.p1.property_code);
    expect(payments).not.toContain(fixture.properties.p2.property_code);
  });

  it("shows Admin every row", async () => {
    signInAsRole("Admin");
    const properties = pageText(await PropertiesPage());

    for (const property of Object.values(fixture.properties)) {
      expect(properties).toContain(property.property_code);
    }
  });
});

describe("permission changes are visible on the next page request", () => {
  it("denies the Tenant lease list immediately after Lease Read is removed", async () => {
    const leaseReadOwn = {
      resource: "Lease" as const,
      action: "Read" as const,
      scope: "Own" as const,
    };

    await removeRolePermission(fixture, "Tenant", leaseReadOwn);
    signInAsRole("Tenant");
    expect(isAccessDenied(await LeasesPage())).toBe(true);

    await addRolePermission(fixture, "Tenant", leaseReadOwn);
    expect(isAccessDenied(await LeasesPage())).toBe(false);
  });
});

describe("non-list page routes", () => {
  function nonListPageCalls(current: TestFixture) {
    return [
      { label: "new property type", page: () => NewPropertyTypePage() },
      { label: "new owner", page: () => NewOwnerPage() },
      { label: "new tenant", page: () => NewTenantPage() },
      { label: "new agent", page: () => NewAgentPage() },
      { label: "new property", page: () => NewPropertyPage() },
      { label: "new lease", page: () => NewLeasePage() },
      { label: "new payment", page: () => NewPaymentPage() },
      { label: "new user", page: () => NewUserPage() },
      { label: "new role", page: () => NewRolePage() },
      {
        label: "edit property type",
        page: () =>
          EditPropertyTypePage({
            params: Promise.resolve({
              id: String(current.propertyTypes.condo.type_id),
            }),
          }),
      },
      {
        label: "edit owner",
        page: () =>
          EditOwnerPage({
            params: Promise.resolve({ id: String(current.owners.o1.owner_id) }),
          }),
      },
      {
        label: "edit tenant",
        page: () =>
          EditTenantPage({
            params: Promise.resolve({
              id: String(current.tenants.t1.tenant_id),
            }),
          }),
      },
      {
        label: "edit agent",
        page: () =>
          EditAgentPage({
            params: Promise.resolve({ id: String(current.agents.a1.agent_id) }),
          }),
      },
      {
        label: "edit property",
        page: () =>
          EditPropertyPage({
            params: Promise.resolve({
              id: String(current.properties.p1.property_id),
            }),
          }),
      },
      {
        label: "edit lease",
        page: () =>
          EditLeasePage({
            params: Promise.resolve({
              id: String(current.leases.l1.lease_id),
            }),
          }),
      },
      {
        label: "edit payment",
        page: () =>
          EditPaymentPage({
            params: Promise.resolve({
              id: String(current.payments.pay1.payment_id),
            }),
          }),
      },
      {
        label: "edit user",
        page: () =>
          EditUserPage({
            params: Promise.resolve({
              id: String(current.users.agent1.user_id),
            }),
          }),
      },
      {
        label: "edit role",
        page: () =>
          EditRolePage({
            params: Promise.resolve({
              id: String(current.roles.Tenant.role_id),
            }),
          }),
      },
      {
        label: "terminate lease",
        page: () =>
          TerminateLeasePage({
            params: Promise.resolve({
              id: String(current.leases.l1.lease_id),
            }),
          }),
      },
      {
        label: "role permissions",
        page: () =>
          RolePermissionsPage({
            params: Promise.resolve({
              id: String(current.roles.Tenant.role_id),
            }),
          }),
      },
    ];
  }

  it("denies every new, edit, terminate and role-permission page to a no-permission account", async () => {
    signInAs(fixture.users.nobody);

    for (const route of nonListPageCalls(fixture)) {
      const result = await route.page();

      expect(isAccessDenied(result), route.label).toBe(true);
    }
  });

  it("lets Admin open every new, edit, terminate and role-permission page", async () => {
    signInAs(fixture.users.admin);

    for (const route of nonListPageCalls(fixture)) {
      const result = await route.page();

      expect(isAccessDenied(result), route.label).toBe(false);
    }
  });
});

describe("protected layout and dashboard", () => {
  it("redirects an unauthenticated request to login", async () => {
    resetTestSession();

    try {
      await ProtectedLayout({ children: null });
      throw new Error("Expected the protected layout to redirect.");
    } catch (error) {
      expect(error).toBeInstanceOf(RedirectError);
      expect((error as RedirectError).destination).toBe("/login");
    }
  });

  it("keeps the dashboard available without resource permissions but exposes no resource data", async () => {
    signInAs(fixture.users.nobody);
    const result = await Home();
    const text = pageText(result);

    expect(isAccessDenied(result)).toBe(false);
    expect(text).toContain("Property Leasing Management");
    expect(text).not.toContain("Owner One");
    expect(text).not.toContain("Tenant One");
  });
});
