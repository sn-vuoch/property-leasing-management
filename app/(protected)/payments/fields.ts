import { PAYMENT_METHODS } from "@/lib/validation/payment";

import type { RecordFormField } from "../_components/record-form";

import type { PaymentFormOptions } from "./form-options";

export function buildPaymentFields(
  options: PaymentFormOptions,
): RecordFormField[] {
  return [
    {
      name: "lease_id",
      label: "Lease",
      type: "select",
      required: true,
      placeholder: "Select a lease",
      options: options.leases.map((lease) => ({
        value: String(lease.lease_id),
        label: lease.label,
      })),
    },
    {
      name: "payment_date",
      label: "Payment date",
      type: "date",
      required: true,
    },
    {
      name: "amount",
      label: "Amount",
      type: "number",
      min: 0.01,
      max: 99_999_999.99,
      step: 0.01,
      placeholder: "Optional",
    },
    {
      name: "rent_month",
      label: "Rent month",
      type: "month",
    },
    {
      name: "payment_method",
      label: "Payment method",
      type: "select",
      placeholder: "Not set",
      options: PAYMENT_METHODS.map((method) => ({
        value: method,
        label: method,
      })),
    },
  ];
}
