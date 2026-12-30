"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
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
import {
  createUserSchema,
  updateUserSchema,
} from "@/lib/validation/user-account";

import { loadUserFormOptions, type UserFormOptions } from "./form-options";

const LIST_PATH = "/users";
const BCRYPT_ROUNDS = 10;
const OPTIONS_MESSAGE =
  "You need permission to view roles, owners, tenants and agents to manage user accounts.";
const FOREIGN_KEY_MESSAGE =
  "The selected role, owner, tenant or agent is no longer available. Please try again.";

function readValues(formData: FormData) {
  return {
    username: getFormValue(formData, "username"),
    role_id: getFormValue(formData, "role_id"),
    owner_id: getFormValue(formData, "owner_id"),
    tenant_id: getFormValue(formData, "tenant_id"),
    agent_id: getFormValue(formData, "agent_id"),
  };
}

function getPassword(formData: FormData) {
  return getFormValue(formData, "password");
}

function optionErrors(
  data: {
    role_id: number;
    owner_id: number | null;
    tenant_id: number | null;
    agent_id: number | null;
  },
  options: UserFormOptions,
): Record<string, string> | null {
  const fieldErrors: Record<string, string> = {};

  if (!options.roles.some((role) => role.role_id === data.role_id)) {
    fieldErrors.role_id = "Select a valid role.";
  }

  if (
    data.owner_id !== null &&
    !options.owners.some((owner) => owner.owner_id === data.owner_id)
  ) {
    fieldErrors.owner_id = "Select a valid owner.";
  }

  if (
    data.tenant_id !== null &&
    !options.tenants.some(
      (tenant) => tenant.tenant_id === data.tenant_id,
    )
  ) {
    fieldErrors.tenant_id = "Select a valid tenant.";
  }

  if (
    data.agent_id !== null &&
    !options.agents.some((agent) => agent.agent_id === data.agent_id)
  ) {
    fieldErrors.agent_id = "Select a valid agent.";
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

function duplicateState(
  error: unknown,
  values: Record<string, string>,
): FormState {
  if (!isUniqueConstraintError(error)) {
    return null;
  }

  const field = getUniqueField(error, [
    "username",
    "owner_id",
    "tenant_id",
    "agent_id",
  ]);

  if (field === "username") {
    return {
      fieldErrors: { username: "That username is already in use." },
      values,
    };
  }

  if (field === "owner_id") {
    return {
      fieldErrors: {
        owner_id: "That owner is already linked to another user account.",
      },
      values,
    };
  }

  if (field === "tenant_id") {
    return {
      fieldErrors: {
        tenant_id: "That tenant is already linked to another user account.",
      },
      values,
    };
  }

  if (field === "agent_id") {
    return {
      fieldErrors: {
        agent_id: "That agent is already linked to another user account.",
      },
      values,
    };
  }

  return {
    formError: "That username or linked record is already in use.",
    values,
  };
}

function foreignKeyState(error: unknown, values: Record<string, string>): FormState {
  return isForeignKeyConstraintError(error)
    ? { formError: FOREIGN_KEY_MESSAGE, values }
    : null;
}

export async function createUser(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("UserAccount", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create users.",
      values,
    };
  }

  const options = await loadUserFormOptions();

  if (!options) {
    return { formError: OPTIONS_MESSAGE, values };
  }

  const parsed = createUserSchema.safeParse({
    ...values,
    password: getPassword(formData),
  });

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = optionErrors(parsed.data, options);

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);

    await prisma.userAccount.create({
      data: {
        username: parsed.data.username,
        role_id: parsed.data.role_id,
        owner_id: parsed.data.owner_id,
        tenant_id: parsed.data.tenant_id,
        agent_id: parsed.data.agent_id,
        password_hash: passwordHash,
        is_active: true,
      },
    });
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

export async function updateUser(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("UserAccount", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit users.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid user.", values };
  }

  const options = await loadUserFormOptions();

  if (!options) {
    return { formError: OPTIONS_MESSAGE, values };
  }

  const parsed = updateUserSchema.safeParse({
    ...values,
    password: getPassword(formData),
  });

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  const fieldErrors = optionErrors(parsed.data, options);

  if (fieldErrors) {
    return { fieldErrors, values };
  }

  try {
    const data: {
      username: string;
      role_id: number;
      owner_id: number | null;
      tenant_id: number | null;
      agent_id: number | null;
      password_hash?: string;
    } = {
      username: parsed.data.username,
      role_id: parsed.data.role_id,
      owner_id: parsed.data.owner_id,
      tenant_id: parsed.data.tenant_id,
      agent_id: parsed.data.agent_id,
    };

    if (parsed.data.password !== null) {
      data.password_hash = await bcrypt.hash(
        parsed.data.password,
        BCRYPT_ROUNDS,
      );
    }

    const result = await prisma.userAccount.updateMany({
      where: {
        AND: [
          { user_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data,
    });

    if (result.count === 0) {
      return {
        formError:
          "This user was not found or you do not have permission to edit it.",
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

async function setUserActive(id: number, active: boolean): Promise<FormState> {
  const permission = await getPermission("UserAccount", "Update");

  if (!permission.allowed) {
    return {
      formError: `You do not have permission to ${
        active ? "activate" : "deactivate"
      } users.`,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid user." };
  }

  if (!active) {
    const session = await auth();
    const currentUserId = Number(session?.user?.id);

    if (Number.isInteger(currentUserId) && currentUserId === id) {
      return { formError: "You cannot deactivate your own account." };
    }
  }

  const result = await prisma.userAccount.updateMany({
    where: {
      AND: [
        { user_id: id },
        ...(permission.where ? [permission.where] : []),
      ],
    },
    data: { is_active: active },
  });

  if (result.count === 0) {
    return {
      formError: `This user was not found or you do not have permission to ${
        active ? "activate" : "deactivate"
      } it.`,
    };
  }

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function activateUser(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  return setUserActive(id, true);
}

export async function deactivateUser(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  void _previousState;
  void _formData;

  return setUserActive(id, false);
}
