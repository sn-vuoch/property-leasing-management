"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  dateOnlyToDate,
  dateToInputValue,
} from "@/lib/dates";
import {
  getFormValue,
  invalidFormState,
  type FormState,
} from "@/lib/form-state";
import { isPositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import {
  isForeignKeyConstraintError,
  isLeaseOverlapError,
} from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";
import { referenceDeleteMessage } from "@/lib/reference-message";
import { leaseSchema, terminationSchema } from "@/lib/validation/lease";

import {
  loadLeaseFormOptions,
  type LeaseFormOptions,
} from "./form-options";

const LIST_PATH = "/leases";
const OVERLAP_MESSAGE =
  "This property already has an active lease with overlapping dates. Change the dates or property, or terminate the existing lease first.";
const SELECTOR_MESSAGE =
  "You need permission to view the properties, tenants and agents required for this lease.";
const FOREIGN_KEY_MESSAGE =
  "The selected property, tenant or agent is no longer available. Please try again.";

function readValues(formData: FormData) {
  return {
    property_id: getFormValue(formData, "property_id"),
    tenant_id: getFormValue(formData, "tenant_id"),
    agent_id: getFormValue(formData, "agent_id"),
    start_date: getFormValue(formData, "start_date"),
    end_date: getFormValue(formData, "end_date"),
    rent_amount: getFormValue(formData, "rent_amount"),
    deposit_amount: getFormValue(formData, "deposit_amount"),
  };
}

function applyFixedFields(
  values: Record<string, string>,
  options: LeaseFormOptions,
) {
  if (options.fixedAgentId !== null) {
    values.agent_id = String(options.fixedAgentId);
  }

  if (options.fixedTenantId !== null) {
    values.tenant_id = String(options.fixedTenantId);
  }
}

function selectorErrors(
  data: { property_id: number; tenant_id: number; agent_id: number },
  options: LeaseFormOptions,
): Record<string, string> | null {
  const fieldErrors: Record<string, string> = {};

  if (
    !options.properties.some(
      (property) => property.property_id === data.property_id,
    )
  ) {
    fieldErrors.property_id = "Select a valid property.";
  }

  if (
    options.fixedTenantId === null &&
    !options.tenants.some((tenant) => tenant.tenant_id === data.tenant_id)
  ) {
    fieldErrors.tenant_id = "Select a valid tenant.";
  }

  if (
    options.fixedAgentId === null &&
    !options.agents.some((agent) => agent.agent_id === data.agent_id)
  ) {
    fieldErrors.agent_id = "Select a valid agent.";
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

function leaseData(data: {
  property_id: number;
  tenant_id: number;
  agent_id: number;
  start_date: string;
  end_date: string;
  rent_amount: string | null;
  deposit_amount: string | null;
}) {
  return {
    property_id: data.property_id,
    tenant_id: data.tenant_id,
    agent_id: data.agent_id,
    start_date: dateOnlyToDate(data.start_date),
    end_date: dateOnlyToDate(data.end_date),
    rent_amount: data.rent_amount,
    deposit_amount: data.deposit_amount,
  };
}

export async function createLease(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Lease", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create leases.",
      values,
    };
  }

  const options = await loadLeaseFormOptions(permission);

  if (!options) {
    return { formError: SELECTOR_MESSAGE, values };
  }

  applyFixedFields(values, options);

  const parsed = leaseSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = selectorErrors(parsed.data, options);

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    await prisma.lease.create({
      data: {
        ...leaseData(parsed.data),
        lease_status: "Pending",
      },
    });
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return { formError: FOREIGN_KEY_MESSAGE, values };
    }

    if (isLeaseOverlapError(error)) {
      return { formError: OVERLAP_MESSAGE, values };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function updateLease(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Lease", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit leases.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid lease.", values };
  }

  const options = await loadLeaseFormOptions(permission);

  if (!options) {
    return { formError: SELECTOR_MESSAGE, values };
  }

  applyFixedFields(values, options);

  const parsed = leaseSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = selectorErrors(parsed.data, options);

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    const result = await prisma.lease.updateMany({
      where: {
        AND: [
          { lease_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: leaseData(parsed.data),
    });

    if (result.count === 0) {
      return {
        formError:
          "This lease was not found or you do not have permission to edit it.",
        values,
      };
    }
  } catch (error) {
    if (isLeaseOverlapError(error)) {
      return { formError: OVERLAP_MESSAGE, values };
    }

    if (isForeignKeyConstraintError(error)) {
      return { formError: FOREIGN_KEY_MESSAGE, values };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function activateLease(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  const permission = await getPermission("Lease", "Update");

  if (!permission.allowed) {
    return { formError: "You do not have permission to activate leases." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid lease." };
  }

  try {
    const result = await prisma.lease.updateMany({
      where: {
        AND: [
          { lease_id: id },
          { lease_status: "Pending" },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: { lease_status: "Active" },
    });

    if (result.count === 0) {
      return {
        formError:
          "This lease was not found or is no longer pending, so it cannot be activated.",
      };
    }
  } catch (error) {
    if (isLeaseOverlapError(error)) {
      return { formError: OVERLAP_MESSAGE };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function terminateLease(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Lease", "Update");
  const values = {
    termination_date: getFormValue(formData, "termination_date"),
  };

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to terminate leases.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid lease.", values };
  }

  const parsed = terminationSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const lease = await prisma.lease.findFirst({
    where: {
      AND: [
        { lease_id: id },
        ...(permission.where ? [permission.where] : []),
      ],
    },
    select: {
      start_date: true,
      end_date: true,
      lease_status: true,
    },
  });

  if (!lease) {
    return {
      formError:
        "This lease was not found or you do not have permission to terminate it.",
      values,
    };
  }

  if (lease.lease_status !== "Active") {
    return {
      formError: "Only active leases can be terminated.",
      values,
    };
  }

  const terminationDate = parsed.data.termination_date;

  if (terminationDate <= dateToInputValue(lease.start_date)) {
    return {
      fieldErrors: {
        termination_date: "Termination date must be after the start date.",
      },
      values,
    };
  }

  if (terminationDate > dateToInputValue(lease.end_date)) {
    return {
      fieldErrors: {
        termination_date:
          "Termination date cannot be after the current end date.",
      },
      values,
    };
  }

  const result = await prisma.lease.updateMany({
    where: {
      AND: [
        { lease_id: id },
        { lease_status: "Active" },
        ...(permission.where ? [permission.where] : []),
      ],
    },
    data: {
      end_date: dateOnlyToDate(terminationDate),
      lease_status: "Terminated",
    },
  });

  if (result.count === 0) {
    return {
      formError:
        "This lease is no longer active, so it cannot be terminated.",
      values,
    };
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function deleteLease(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  const permission = await getPermission("Lease", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete leases." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid lease." };
  }

  const where = {
    AND: [
      { lease_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.lease.findFirst({
    where,
    select: { lease_id: true },
  });

  if (!record) {
    return {
      formError:
        "This lease was not found or you do not have permission to delete it.",
    };
  }

  const paymentCount = await prisma.payment.count({
    where: { lease_id: id },
  });
  const referenceMessage = referenceDeleteMessage(
    "lease",
    `lease #${record.lease_id}`,
    [{ count: paymentCount, singular: "payment", plural: "payments" }],
  );

  if (referenceMessage) {
    return {
      formError: `${referenceMessage} Terminate the lease instead.`,
    };
  }

  try {
    const result = await prisma.lease.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This lease was not found or you do not have permission to delete it.",
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return {
        formError: `Cannot delete lease #${record.lease_id} because other records still reference it. Terminate the lease instead.`,
      };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
