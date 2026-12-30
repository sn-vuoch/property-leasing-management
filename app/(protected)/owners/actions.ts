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
import { ownerSchema } from "@/lib/validation/owner";

const LIST_PATH = "/owners";
const DUPLICATE_MESSAGE = "An owner with that email already exists.";

function readValues(formData: FormData) {
  return {
    full_name: getFormValue(formData, "full_name"),
    phone: getFormValue(formData, "phone"),
    email: getFormValue(formData, "email"),
    address: getFormValue(formData, "address"),
  };
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  if (getUniqueField(error, ["email"])) {
    return { fieldErrors: { email: DUPLICATE_MESSAGE }, values };
  }

  return { formError: DUPLICATE_MESSAGE, values };
}

export async function createOwner(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Owner", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create owners.",
      values,
    };
  }

  const parsed = ownerSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    await prisma.owner.create({ data: parsed.data });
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

export async function updateOwner(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Owner", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit owners.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid owner.", values };
  }

  const parsed = ownerSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    const result = await prisma.owner.updateMany({
      where: {
        AND: [
          { owner_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This owner was not found or you do not have permission to edit it.",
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

export async function deleteOwner(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  // useActionState passes these two arguments; deletion has no fields to read.
  void _previousState;
  void _formData;

  const permission = await getPermission("Owner", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete owners." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid owner." };
  }

  const where = {
    AND: [
      { owner_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.owner.findFirst({
    where,
    select: { full_name: true },
  });

  if (!record) {
    return {
      formError:
        "This owner was not found or you do not have permission to delete it.",
    };
  }

  const [propertyCount, accountCount] = await Promise.all([
    prisma.property.count({ where: { owner_id: id } }),
    prisma.userAccount.count({ where: { owner_id: id } }),
  ]);
  const referenceMessage = referenceDeleteMessage(
    "owner",
    record.full_name,
    [
      { count: propertyCount, singular: "property", plural: "properties" },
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
    const result = await prisma.owner.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This owner was not found or you do not have permission to delete it.",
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
