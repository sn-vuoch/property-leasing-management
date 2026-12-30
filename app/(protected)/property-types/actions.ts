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
import { propertyTypeSchema } from "@/lib/validation/property-type";

const LIST_PATH = "/property-types";
const DUPLICATE_MESSAGE = "A property type with that name already exists.";

function readValues(formData: FormData) {
  return {
    type_name: getFormValue(formData, "type_name"),
    description: getFormValue(formData, "description"),
  };
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  if (getUniqueField(error, ["type_name"])) {
    return { fieldErrors: { type_name: DUPLICATE_MESSAGE }, values };
  }

  return { formError: DUPLICATE_MESSAGE, values };
}

export async function createPropertyType(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("PropertyType", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create property types.",
      values,
    };
  }

  const parsed = propertyTypeSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    await prisma.propertyType.create({ data: parsed.data });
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

export async function updatePropertyType(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("PropertyType", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit property types.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid property type.", values };
  }

  const parsed = propertyTypeSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    const result = await prisma.propertyType.updateMany({
      where: {
        AND: [
          { type_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This property type was not found or you do not have permission to edit it.",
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

export async function deletePropertyType(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  // useActionState passes these two arguments; deletion has no fields to read.
  void _previousState;
  void _formData;

  const permission = await getPermission("PropertyType", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete property types." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid property type." };
  }

  const where = {
    AND: [
      { type_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.propertyType.findFirst({
    where,
    select: { type_name: true },
  });

  if (!record) {
    return {
      formError:
        "This property type was not found or you do not have permission to delete it.",
    };
  }

  const propertyCount = await prisma.property.count({
    where: { type_id: id },
  });
  const referenceMessage = referenceDeleteMessage(
    "property type",
    record.type_name,
    [{ count: propertyCount, singular: "property", plural: "properties" }],
  );

  if (referenceMessage) {
    return { formError: referenceMessage };
  }

  try {
    const result = await prisma.propertyType.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This property type was not found or you do not have permission to delete it.",
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return {
        formError: `Cannot delete "${record.type_name}" because other records still reference it.`,
      };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
