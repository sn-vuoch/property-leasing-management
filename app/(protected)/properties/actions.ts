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
import { propertySchema } from "@/lib/validation/property";

import { loadPropertyFormOptions } from "./form-options";

const LIST_PATH = "/properties";
const DUPLICATE_MESSAGE = "A property with that code already exists.";
const FOREIGN_KEY_MESSAGE =
  "The selected owner or property type is no longer available. Please try again.";

function readValues(formData: FormData) {
  return {
    property_code: getFormValue(formData, "property_code"),
    owner_id: getFormValue(formData, "owner_id"),
    type_id: getFormValue(formData, "type_id"),
    address: getFormValue(formData, "address"),
    city: getFormValue(formData, "city"),
    bedrooms: getFormValue(formData, "bedrooms"),
    area_sqm: getFormValue(formData, "area_sqm"),
    listed_rent: getFormValue(formData, "listed_rent"),
    property_status: getFormValue(formData, "property_status"),
  };
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  if (getUniqueField(error, ["property_code"])) {
    return { fieldErrors: { property_code: DUPLICATE_MESSAGE }, values };
  }

  return { formError: DUPLICATE_MESSAGE, values };
}

function foreignKeyState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  return isForeignKeyConstraintError(error)
    ? { formError: FOREIGN_KEY_MESSAGE, values }
    : null;
}

function optionErrors(
  data: { owner_id: number; type_id: number },
  owners: { owner_id: number }[],
  propertyTypes: { type_id: number }[],
): Record<string, string> | null {
  const fieldErrors: Record<string, string> = {};

  if (!owners.some((owner) => owner.owner_id === data.owner_id)) {
    fieldErrors.owner_id = "Select a valid owner.";
  }

  if (
    !propertyTypes.some(
      (propertyType) => propertyType.type_id === data.type_id,
    )
  ) {
    fieldErrors.type_id = "Select a valid property type.";
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

export async function createProperty(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Property", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create properties.",
      values,
    };
  }

  if (permission.scope === "Own") {
    if (permission.ownerId === null) {
      return { formError: "Your account is not linked to an owner.", values };
    }

    values.owner_id = String(permission.ownerId);
  }

  const options = await loadPropertyFormOptions();

  if (!options) {
    return {
      formError:
        "You need permission to view owners and property types to save a property.",
      values,
    };
  }

  const parsed = propertySchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = optionErrors(
    parsed.data,
    options.owners,
    options.propertyTypes,
  );

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    await prisma.property.create({ data: parsed.data });
  } catch (error) {
    const duplicate = duplicateState(error, values);

    if (duplicate) {
      return duplicate;
    }

    const foreignKey = foreignKeyState(error, values);

    if (foreignKey) {
      return foreignKey;
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function updateProperty(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Property", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit properties.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid property.", values };
  }

  if (permission.scope === "Own") {
    if (permission.ownerId === null) {
      return { formError: "Your account is not linked to an owner.", values };
    }

    values.owner_id = String(permission.ownerId);
  }

  const options = await loadPropertyFormOptions();

  if (!options) {
    return {
      formError:
        "You need permission to view owners and property types to save a property.",
      values,
    };
  }

  const parsed = propertySchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = optionErrors(
    parsed.data,
    options.owners,
    options.propertyTypes,
  );

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    const result = await prisma.property.updateMany({
      where: {
        AND: [
          { property_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This property was not found or you do not have permission to edit it.",
        values,
      };
    }
  } catch (error) {
    const duplicate = duplicateState(error, values);

    if (duplicate) {
      return duplicate;
    }

    const foreignKey = foreignKeyState(error, values);

    if (foreignKey) {
      return foreignKey;
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function deleteProperty(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  // useActionState passes these two arguments; deletion has no fields to read.
  void _previousState;
  void _formData;

  const permission = await getPermission("Property", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete properties." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid property." };
  }

  const where = {
    AND: [
      { property_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.property.findFirst({
    where,
    select: { property_code: true },
  });

  if (!record) {
    return {
      formError:
        "This property was not found or you do not have permission to delete it.",
    };
  }

  const leaseCount = await prisma.lease.count({ where: { property_id: id } });
  const referenceMessage = referenceDeleteMessage(
    "property",
    record.property_code,
    [{ count: leaseCount, singular: "lease", plural: "leases" }],
  );

  if (referenceMessage) {
    return { formError: referenceMessage };
  }

  try {
    const result = await prisma.property.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This property was not found or you do not have permission to delete it.",
      };
    }
  } catch (error) {
    if (isForeignKeyConstraintError(error)) {
      return {
        formError: `Cannot delete "${record.property_code}" because other records still reference it.`,
      };
    }

    throw error;
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}
