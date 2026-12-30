import { z } from "zod";

import {
  optionalDecimal,
  optionalInteger,
  requiredId,
  requiredText,
} from "./shared";

export const PROPERTY_STATUSES = ["Available", "Maintenance", "Inactive"] as const;

export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

function isPropertyStatus(value: string): value is PropertyStatus {
  return (PROPERTY_STATUSES as readonly string[]).includes(value);
}

const propertyStatus = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || isPropertyStatus(value),
    "Select a valid property status.",
  )
  .transform((value) => (value === "" ? null : (value as PropertyStatus)));

export const propertySchema = z.object({
  property_code: requiredText(20, "Property code"),
  owner_id: requiredId("Owner"),
  type_id: requiredId("Property type"),
  address: requiredText(255, "Address"),
  city: requiredText(50, "City"),
  bedrooms: optionalInteger(2_147_483_647, "Bedrooms"),
  area_sqm: optionalDecimal(999_999.99, "Area (m²)"),
  listed_rent: optionalDecimal(99_999_999.99, "Listed rent"),
  property_status: propertyStatus,
});
