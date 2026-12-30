import { z } from "zod";

import {
  optionalDecimal,
  optionalNonNegativeDecimal,
  requiredDateOnly,
  requiredId,
} from "./shared";

export const leaseSchema = z
  .object({
    property_id: requiredId("Property"),
    tenant_id: requiredId("Tenant"),
    agent_id: requiredId("Agent"),
    start_date: requiredDateOnly("Start date"),
    end_date: requiredDateOnly("End date"),
    rent_amount: optionalDecimal(99_999_999.99, "Rent amount"),
    deposit_amount: optionalNonNegativeDecimal(
      99_999_999.99,
      "Deposit amount",
    ),
  })
  .refine((data) => data.end_date > data.start_date, {
    path: ["end_date"],
    message: "End date must be after the start date.",
  });

export const terminationSchema = z.object({
  termination_date: requiredDateOnly("Termination date"),
});
