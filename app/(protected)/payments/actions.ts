"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  dateOnlyToDate,
  monthToFirstDate,
} from "@/lib/dates";
import {
  getFormValue,
  invalidFormState,
  type FormState,
} from "@/lib/form-state";
import { isPositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import { isForeignKeyConstraintError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";
import { paymentSchema } from "@/lib/validation/payment";

import { loadPaymentFormOptions } from "./form-options";

const LIST_PATH = "/payments";
const SELECTOR_MESSAGE =
  "You need permission to view leases to choose a lease for this payment.";
const LEASE_MESSAGE =
  "The selected lease is no longer available. Please try again.";

function readValues(formData: FormData) {
  return {
    lease_id: getFormValue(formData, "lease_id"),
    payment_date: getFormValue(formData, "payment_date"),
    amount: getFormValue(formData, "amount"),
    rent_month: getFormValue(formData, "rent_month"),
    payment_method: getFormValue(formData, "payment_method"),
  };
}

function paymentData(data: {
  lease_id: number;
  payment_date: string;
  amount: string | null;
  rent_month: string | null;
  payment_method: string | null;
}) {
  return {
    lease_id: data.lease_id,
    payment_date: dateOnlyToDate(data.payment_date),
    amount: data.amount,
    rent_month: data.rent_month ? monthToFirstDate(data.rent_month) : null,
    payment_method: data.payment_method,
  };
}

export async function createPayment(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Payment", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create payments.",
      values,
    };
  }

  const options = await loadPaymentFormOptions(permission);

  if (!options) {
    return { formError: SELECTOR_MESSAGE, values };
  }

  const parsed = paymentSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  if (
    !options.leases.some((lease) => lease.lease_id === parsed.data.lease_id)
  ) {
    return {
      fieldErrors: { lease_id: "Select a valid lease." },
      values,
    };
  }

  try {
    await prisma.payment.create({ data: paymentData(parsed.data) });
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return { formError: LEASE_MESSAGE, values };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function updatePayment(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Payment", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit payments.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid payment.", values };
  }

  const options = await loadPaymentFormOptions(permission);

  if (!options) {
    return { formError: SELECTOR_MESSAGE, values };
  }

  const parsed = paymentSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  if (
    !options.leases.some((lease) => lease.lease_id === parsed.data.lease_id)
  ) {
    return {
      fieldErrors: { lease_id: "Select a valid lease." },
      values,
    };
  }

  try {
    const result = await prisma.payment.updateMany({
      where: {
        AND: [
          { payment_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: paymentData(parsed.data),
    });

    if (result.count === 0) {
      return {
        formError:
          "This payment was not found or you do not have permission to edit it.",
        values,
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return { formError: LEASE_MESSAGE, values };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function deletePayment(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  const permission = await getPermission("Payment", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete payments." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid payment." };
  }

  const result = await prisma.payment.deleteMany({
    where: {
      AND: [
        { payment_id: id },
        ...(permission.where ? [permission.where] : []),
      ],
    },
  });

  if (result.count === 0) {
    return {
      formError:
        "This payment was not found or you do not have permission to delete it.",
    };
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
