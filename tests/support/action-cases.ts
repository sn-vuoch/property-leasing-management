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
import type {
  PermissionAction,
  PermissionResource,
} from "@/lib/permission-core";

import { makeFormData } from "./actions";
import {
  permissionKey,
  TEST_PASSWORD,
  type TestFixture,
} from "./fixture";

const actionModules = {
  "property-types": propertyTypeActions,
  owners: ownerActions,
  tenants: tenantActions,
  agents: agentActions,
  properties: propertyActions,
  leases: leaseActions,
  payments: paymentActions,
  users: userActions,
  roles: roleActions,
  "role-permissions": rolePermissionActions,
};

export type ActionCase = {
  id: string;
  run: () => Promise<FormState>;
};

/** Every exported server action that must have a resource permission. */
export function listProtectedActionExports(): string[] {
  return Object.entries(actionModules).flatMap(([moduleName, actionModule]) =>
    Object.entries(actionModule)
      .filter(([, value]) => typeof value === "function")
      .map(([actionName]) => `${moduleName}.${actionName}`),
  );
}

/**
 * Valid calls for all 31 protected server actions. Tests use this table to
 * prove that every export denies missing permission and allows the correct
 * Admin action.
 */
export function buildActionCases(fixture: TestFixture): ActionCase[] {
  const permissionIds = [
    permissionKey({ resource: "PropertyType", action: "Read", scope: "All" }),
    permissionKey({ resource: "Role", action: "Read", scope: "All" }),
  ].map((key) => String(fixture.permissions.get(key)));

  return [
    {
      id: "property-types.createPropertyType",
      run: () =>
        propertyTypeActions.createPropertyType(
          null,
          makeFormData({ type_name: "Townhouse", description: "New type" }),
        ),
    },
    {
      id: "property-types.updatePropertyType",
      run: () =>
        propertyTypeActions.updatePropertyType(
          fixture.propertyTypes.house.type_id,
          null,
          makeFormData({ type_name: "House", description: "Updated" }),
        ),
    },
    {
      id: "property-types.deletePropertyType",
      run: () =>
        propertyTypeActions.deletePropertyType(
          fixture.propertyTypes.unused.type_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "owners.createOwner",
      run: () =>
        ownerActions.createOwner(
          null,
          makeFormData({
            full_name: "New Owner",
            phone: "040 000 001",
            email: "new.owner@example.test",
            address: "New Street",
          }),
        ),
    },
    {
      id: "owners.updateOwner",
      run: () =>
        ownerActions.updateOwner(
          fixture.owners.o4.owner_id,
          null,
          makeFormData({
            full_name: "Owner Four Updated",
            phone: "040 000 004",
            email: "owner.four@example.test",
            address: "",
          }),
        ),
    },
    {
      id: "owners.deleteOwner",
      run: () =>
        ownerActions.deleteOwner(
          fixture.owners.o4.owner_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "tenants.createTenant",
      run: () =>
        tenantActions.createTenant(
          null,
          makeFormData({
            full_name: "New Tenant",
            national_id: "NEW-ID-001",
            phone: "050 000 001",
            email: "new.tenant@example.test",
          }),
        ),
    },
    {
      id: "tenants.updateTenant",
      run: () =>
        tenantActions.updateTenant(
          fixture.tenants.t5.tenant_id,
          null,
          makeFormData({
            full_name: "Tenant Five Updated",
            national_id: "TEST-ID-5",
            phone: "050 000 005",
            email: "tenant.five@example.test",
          }),
        ),
    },
    {
      id: "tenants.deleteTenant",
      run: () =>
        tenantActions.deleteTenant(
          fixture.tenants.t5.tenant_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "agents.createAgent",
      run: () =>
        agentActions.createAgent(
          null,
          makeFormData({
            full_name: "New Agent",
            phone: "060 000 001",
            email: "new.agent@example.test",
            hire_date: "2024-02-01",
          }),
        ),
    },
    {
      id: "agents.updateAgent",
      run: () =>
        agentActions.updateAgent(
          fixture.agents.a4.agent_id,
          null,
          makeFormData({
            full_name: "Agent Four Updated",
            phone: "060 000 004",
            email: "agent.four@example.test",
            hire_date: "2024-01-04",
          }),
        ),
    },
    {
      id: "agents.deleteAgent",
      run: () =>
        agentActions.deleteAgent(
          fixture.agents.a4.agent_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "properties.createProperty",
      run: () =>
        propertyActions.createProperty(
          null,
          makeFormData({
            property_code: "NEW-008",
            owner_id: String(fixture.owners.o3.owner_id),
            type_id: String(fixture.propertyTypes.condo.type_id),
            address: "8 New Street",
            city: "Test City",
            bedrooms: "3",
            area_sqm: "95.50",
            listed_rent: "650.00",
            property_status: "Available",
          }),
        ),
    },
    {
      id: "properties.updateProperty",
      run: () =>
        propertyActions.updateProperty(
          fixture.properties.p6.property_id,
          null,
          makeFormData({
            property_code: "LEASE-006",
            owner_id: String(fixture.owners.o3.owner_id),
            type_id: String(fixture.propertyTypes.house.type_id),
            address: "6 Updated Street",
            city: "Test City",
            bedrooms: "2",
            area_sqm: "88.00",
            listed_rent: "550.00",
            property_status: "Maintenance",
          }),
        ),
    },
    {
      id: "properties.deleteProperty",
      run: () =>
        propertyActions.deleteProperty(
          fixture.properties.p7.property_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "leases.createLease",
      run: () =>
        leaseActions.createLease(
          null,
          makeFormData({
            property_id: String(fixture.properties.p5.property_id),
            tenant_id: String(fixture.tenants.t1.tenant_id),
            agent_id: String(fixture.agents.a1.agent_id),
            start_date: "2028-01-01",
            end_date: "2028-06-30",
            rent_amount: "550.00",
            deposit_amount: "1100.00",
          }),
        ),
    },
    {
      id: "leases.updateLease",
      run: () =>
        leaseActions.updateLease(
          fixture.leases.l3.lease_id,
          null,
          makeFormData({
            property_id: String(fixture.properties.p3.property_id),
            tenant_id: String(fixture.tenants.t1.tenant_id),
            agent_id: String(fixture.agents.a1.agent_id),
            start_date: "2027-02-01",
            end_date: "2027-04-30",
            rent_amount: "525.00",
            deposit_amount: "1050.00",
          }),
        ),
    },
    {
      id: "leases.activateLease",
      run: () =>
        leaseActions.activateLease(
          fixture.leases.l4.lease_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "leases.terminateLease",
      run: () =>
        leaseActions.terminateLease(
          fixture.leases.l1.lease_id,
          null,
          makeFormData({ termination_date: "2026-06-30" }),
        ),
    },
    {
      id: "leases.deleteLease",
      run: () =>
        leaseActions.deleteLease(
          fixture.leases.l6.lease_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "payments.createPayment",
      run: () =>
        paymentActions.createPayment(
          null,
          makeFormData({
            lease_id: String(fixture.leases.l1.lease_id),
            payment_date: "2026-02-05",
            amount: "25.00",
            rent_month: "2026-02",
            payment_method: "QR",
          }),
        ),
    },
    {
      id: "payments.updatePayment",
      run: () =>
        paymentActions.updatePayment(
          fixture.payments.pay3.payment_id,
          null,
          makeFormData({
            lease_id: String(fixture.leases.l2.lease_id),
            payment_date: "2026-01-08",
            amount: "75.00",
            rent_month: "2026-01",
            payment_method: "Cash",
          }),
        ),
    },
    {
      id: "payments.deletePayment",
      run: () =>
        paymentActions.deletePayment(
          fixture.payments.pay3.payment_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "users.createUser",
      run: () =>
        userActions.createUser(
          null,
          makeFormData({
            username: "new_account",
            role_id: String(fixture.roles.Tenant.role_id),
            owner_id: "",
            tenant_id: String(fixture.tenants.t4.tenant_id),
            agent_id: "",
            password: TEST_PASSWORD,
          }),
        ),
    },
    {
      id: "users.updateUser",
      run: () =>
        userActions.updateUser(
          fixture.users.nobody.user_id,
          null,
          makeFormData({
            username: "nobody_renamed",
            role_id: String(fixture.roles.NoAccess.role_id),
            owner_id: "",
            tenant_id: "",
            agent_id: "",
            password: "",
          }),
        ),
    },
    {
      id: "users.activateUser",
      run: () =>
        userActions.activateUser(
          fixture.users.inactiveTenant.user_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "users.deactivateUser",
      run: () =>
        userActions.deactivateUser(
          fixture.users.nobody.user_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "roles.createRole",
      run: () =>
        roleActions.createRole(
          null,
          makeFormData({ role_name: "New Role" }),
        ),
    },
    {
      id: "roles.updateRole",
      run: () =>
        roleActions.updateRole(
          fixture.roles.Empty.role_id,
          null,
          makeFormData({ role_name: "Empty Renamed" }),
        ),
    },
    {
      id: "roles.deleteRole",
      run: () =>
        roleActions.deleteRole(
          fixture.roles.Empty.role_id,
          null,
          new FormData(),
        ),
    },
    {
      id: "role-permissions.saveRolePermissions",
      run: () =>
        rolePermissionActions.saveRolePermissions(
          fixture.roles.Empty.role_id,
          null,
          makeFormData({ permission_ids: permissionIds }),
        ),
    },
  ];
}

const resourceByModule = {
  "property-types": "PropertyType",
  owners: "Owner",
  tenants: "Tenant",
  agents: "Agent",
  properties: "Property",
  leases: "Lease",
  payments: "Payment",
  users: "UserAccount",
  roles: "Role",
} as const satisfies Record<string, PermissionResource>;

/**
 * The permission each action must ask for. Keeping this separate from the
 * action implementation lets a test catch an action that checks the wrong
 * resource or action while still passing an Admin-only smoke test.
 */
export function requiredPermissionForActionCase(id: string): {
  resource: PermissionResource;
  action: PermissionAction;
} {
  const [moduleName, actionName] = id.split(".");

  if (!moduleName || !actionName) {
    throw new Error(`Invalid action case id: ${id}`);
  }

  if (moduleName === "role-permissions") {
    return { resource: "RolePermission", action: "Update" };
  }

  const resource =
    resourceByModule[moduleName as keyof typeof resourceByModule];

  if (!resource) {
    throw new Error(`No resource mapped for module ${moduleName}.`);
  }

  if (actionName.startsWith("create")) {
    return { resource, action: "Create" };
  }

  if (actionName.startsWith("delete")) {
    return { resource, action: "Delete" };
  }

  if (
    actionName.startsWith("update") ||
    actionName === "activateLease" ||
    actionName === "terminateLease" ||
    actionName === "activateUser" ||
    actionName === "deactivateUser"
  ) {
    return { resource, action: "Update" };
  }

  throw new Error(`No required permission mapped for action ${id}.`);
}
