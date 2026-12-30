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
import { roleSchema } from "@/lib/validation/role";

const LIST_PATH = "/roles";
const DUPLICATE_MESSAGE = "A role with that name already exists.";

function readValues(formData: FormData) {
  return {
    role_name: getFormValue(formData, "role_name"),
  };
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  if (getUniqueField(error, ["role_name"])) {
    return { fieldErrors: { role_name: DUPLICATE_MESSAGE }, values };
  }

  return { formError: DUPLICATE_MESSAGE, values };
}

export async function createRole(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Role", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create roles.",
      values,
    };
  }

  const parsed = roleSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    await prisma.role.create({ data: parsed.data });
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

export async function updateRole(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Role", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit roles.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid role.", values };
  }

  const parsed = roleSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    const result = await prisma.role.updateMany({
      where: {
        AND: [
          { role_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This role was not found or you do not have permission to edit it.",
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

export async function deleteRole(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  const permission = await getPermission("Role", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete roles." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid role." };
  }

  const where = {
    AND: [
      { role_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.role.findFirst({
    where,
    select: { role_name: true },
  });

  if (!record) {
    return {
      formError:
        "This role was not found or you do not have permission to delete it.",
    };
  }

  const [userCount, grantCount] = await Promise.all([
    prisma.userAccount.count({ where: { role_id: id } }),
    prisma.rolePermission.count({ where: { role_id: id } }),
  ]);
  const referenceMessage = referenceDeleteMessage("role", record.role_name, [
    {
      count: userCount,
      singular: "user account",
      plural: "user accounts",
    },
    {
      count: grantCount,
      singular: "permission grant",
      plural: "permission grants",
    },
  ]);

  if (referenceMessage) {
    return { formError: referenceMessage };
  }

  try {
    const result = await prisma.role.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This role was not found or you do not have permission to delete it.",
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return {
        formError: `Cannot delete role "${record.role_name}" because other records still reference it.`,
      };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
