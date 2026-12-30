import type { RecordFormField } from "../_components/record-form";

import type { LeaseFormOptions } from "./form-options";

export function buildLeaseFields(options: LeaseFormOptions): RecordFormField[] {
  const agentOptions =
    options.fixedAgentId !== null
      ? [
          {
            value: String(options.fixedAgentId),
            label: "Your agent account",
          },
        ]
      : options.agents.map((agent) => ({
          value: String(agent.agent_id),
          label: agent.full_name,
        }));
  const tenantOptions =
    options.fixedTenantId !== null
      ? [
          {
            value: String(options.fixedTenantId),
            label: "Your tenant record",
          },
        ]
      : options.tenants.map((tenant) => ({
          value: String(tenant.tenant_id),
          label: tenant.full_name,
        }));

  return [
    {
      name: "property_id",
      label: "Property",
      type: "select",
      required: true,
      placeholder: "Select a property",
      options: options.properties.map((property) => ({
        value: String(property.property_id),
        label: `${property.property_code} — ${property.address}, ${property.city}`,
      })),
    },
    {
      name: "tenant_id",
      label: "Tenant",
      type: "select",
      required: true,
      disabled: options.fixedTenantId !== null,
      placeholder: "Select a tenant",
      options: tenantOptions,
    },
    {
      name: "agent_id",
      label: "Agent",
      type: "select",
      required: true,
      disabled: options.fixedAgentId !== null,
      placeholder: "Select an agent",
      options: agentOptions,
    },
    {
      name: "start_date",
      label: "Start date",
      type: "date",
      required: true,
    },
    {
      name: "end_date",
      label: "End date",
      type: "date",
      required: true,
    },
    {
      name: "rent_amount",
      label: "Rent amount",
      type: "number",
      min: 0.01,
      max: 99_999_999.99,
      step: 0.01,
      placeholder: "Optional",
    },
    {
      name: "deposit_amount",
      label: "Deposit amount",
      type: "number",
      min: 0,
      max: 99_999_999.99,
      step: 0.01,
      placeholder: "Optional",
    },
  ];
}
