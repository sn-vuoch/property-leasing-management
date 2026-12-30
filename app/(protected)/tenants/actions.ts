"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  getFormValue,
  invalidFormState,
  type FormState,
} from "@/lib/form-state";
import { isPositiveId } from "@/lib/ids";
import { getPermission } from "@/lib/permissions";
import {
  getUniqueField,
  isForeignKeyConstraintError,
  isUniqueConstraintError,
} from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";
import { referenceDeleteMessage } from "@/lib/reference-message";
import { tenantSchema } from "@/lib/validation/tenant";

const LIST_PATH = "/tenants";
const NATIONAL_ID_MESSAGE = "A tenant with that national ID already exists.";
const EMAIL_MESSAGE = "A tenant with that email already exists.";
const DUPLICATE_MESSAGE =
  "A tenant with that national ID or email already exists.";

function readValues(formData: FormData) {
  return {
    full_name: getFormValue(formData, "full_name"),
    national_id: getFormValue(formData, "national_id"),
    phone: getFormValue(formData, "phone"),
    email: getFormValue(formData, "email"),
  };
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  const field = getUniqueField(error, ["national_id", "email"]);

  if (field === "national_id") {
    return { fieldErrors: { national_id: NATIONAL_ID_MESSAGE }, values };
  }

  if (field === "email") {
    return { fieldErrors: { email: EMAIL_MESSAGE }, values };
  }

  return { formError: DUPLICATE_MESSAGE, values };
}

export async function createTenant(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Tenant", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create tenants.",
      values,
    };
  }

  const parsed = tenantSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    await prisma.tenant.create({ data: parsed.data });
  } catch (error) {
    const duplicate = duplicateState(error, values);

    if (duplicate) {
      return duplicate;
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function updateTenant(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Tenant", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit tenants.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid tenant.", values };
  }

  const parsed = tenantSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    const result = await prisma.tenant.updateMany({
      where: {
        AND: [
          { tenant_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This tenant was not found or you do not have permission to edit it.",
        values,
      };
    }
  } catch (error) {
    const duplicate = duplicateState(error, values);

    if (duplicate) {
      return duplicate;
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function deleteTenant(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  // useActionState passes these two arguments; deletion has no fields to read.
  void _previousState;
  void _formData;

  const permission = await getPermission("Tenant", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete tenants." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid tenant." };
  }

  const where = {
    AND: [
      { tenant_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.tenant.findFirst({
    where,
    select: { full_name: true },
  });

  if (!record) {
    return {
      formError:
        "This tenant was not found or you do not have permission to delete it.",
    };
  }

  const [leaseCount, accountCount] = await Promise.all([
    prisma.lease.count({ where: { tenant_id: id } }),
    prisma.userAccount.count({ where: { tenant_id: id } }),
  ]);
  const referenceMessage = referenceDeleteMessage(
    "tenant",
    record.full_name,
    [
      { count: leaseCount, singular: "lease", plural: "leases" },
      {
        count: accountCount,
        singular: "user account",
        plural: "user accounts",
      },
    ],
  );

  if (referenceMessage) {
    return { formError: referenceMessage };
  }

  try {
    const result = await prisma.tenant.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This tenant was not found or you do not have permission to delete it.",
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return {
        formError: `Cannot delete "${record.full_name}" because other records still reference it.`,
      };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
