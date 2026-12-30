import { z } from "zod";

import {
  optionalDecimal,
  optionalMonth,
  requiredDateOnly,
  requiredId,
} from "./shared";

export const PAYMENT_METHODS = ["Cash", "Bank Transfer", "QR"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

const paymentMethod = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || isPaymentMethod(value),
    "Select a valid payment method.",
  )
  .transform((value) => (value === "" ? null : (value as PaymentMethod)));

export const paymentSchema = z.object({
  lease_id: requiredId("Lease"),
  payment_date: requiredDateOnly("Payment date"),
  amount: optionalDecimal(99_999_999.99, "Amount"),
  rent_month: optionalMonth("Rent month"),
  payment_method: paymentMethod,
});
