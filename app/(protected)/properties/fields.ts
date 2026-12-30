import type { RecordFormField } from "../_components/record-form";
import { PROPERTY_STATUSES } from "@/lib/validation/property";

type OwnerOption = {
  owner_id: number;
  full_name: string;
};

type PropertyTypeOption = {
  type_id: number;
  type_name: string;
};

export function buildPropertyFields({
  owners,
  propertyTypes,
}: {
  owners: OwnerOption[];
  propertyTypes: PropertyTypeOption[];
}): RecordFormField[] {
  return [
    {
      name: "property_code",
      label: "Property code",
      type: "text",
      required: true,
      maxLength: 20,
    },
    {
      name: "owner_id",
      label: "Owner",
      type: "select",
      required: true,
      placeholder: "Select an owner",
      options: owners.map((owner) => ({
        value: String(owner.owner_id),
        label: owner.full_name,
      })),
    },
    {
      name: "type_id",
      label: "Property type",
      type: "select",
      required: true,
      placeholder: "Select a property type",
      options: propertyTypes.map((propertyType) => ({
        value: String(propertyType.type_id),
        label: propertyType.type_name,
      })),
    },
    {
      name: "address",
      label: "Address",
      type: "text",
      required: true,
      maxLength: 255,
    },
    {
      name: "city",
      label: "City",
      type: "text",
      required: true,
      maxLength: 50,
    },
    {
      name: "bedrooms",
      label: "Bedrooms",
      type: "number",
      min: 0,
      max: 2_147_483_647,
      step: 1,
      placeholder: "Optional",
    },
    {
      name: "area_sqm",
      label: "Area (m²)",
      type: "number",
      min: 0.01,
      max: 999_999.99,
      step: 0.01,
      placeholder: "Optional",
    },
    {
      name: "listed_rent",
      label: "Listed rent",
      type: "number",
      min: 0.01,
      max: 99_999_999.99,
      step: 0.01,
      placeholder: "Optional",
    },
    {
      name: "property_status",
      label: "Status",
      type: "select",
      placeholder: "Not set",
      options: PROPERTY_STATUSES.map((status) => ({
        value: status,
        label: status,
      })),
    },
  ];
}
