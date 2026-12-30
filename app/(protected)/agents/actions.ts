"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { dateOnlyToDate } from "@/lib/dates";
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
import { agentSchema } from "@/lib/validation/agent";

const LIST_PATH = "/agents";
const DUPLICATE_MESSAGE = "An agent with that email already exists.";

function readValues(formData: FormData) {
  return {
    full_name: getFormValue(formData, "full_name"),
    phone: getFormValue(formData, "phone"),
    email: getFormValue(formData, "email"),
    hire_date: getFormValue(formData, "hire_date"),
  };
}

function agentData(data: {
  full_name: string;
  phone: string;
  email: string;
  hire_date: string;
}) {
  return {
    ...data,
    hire_date: dateOnlyToDate(data.hire_date),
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

export async function createAgent(
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Agent", "Create");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to create agents.",
      values,
    };
  }

  const parsed = agentSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    await prisma.agent.create({ data: agentData(parsed.data) });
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

export async function updateAgent(
  id: number,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  const permission = await getPermission("Agent", "Update");
  const values = readValues(formData);

  if (!permission.allowed) {
    return {
      formError: "You do not have permission to edit agents.",
      values,
    };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid agent.", values };
  }

  const parsed = agentSchema.safeParse(values);

  if (!parsed.success) {
    return invalidFormState(parsed.error, values);
  }

  try {
    const result = await prisma.agent.updateMany({
      where: {
        AND: [
          { agent_id: id },
          ...(permission.where ? [permission.where] : []),
        ],
      },
      data: agentData(parsed.data),
    });

    if (result.count === 0) {
      return {
        formError:
          "This agent was not found or you do not have permission to edit it.",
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

export async function deleteAgent(
  id: number,
  _previousState: FormState,
  _formData: FormData,
): Promise<FormState> {
  // useActionState passes these two arguments; deletion has no fields to read.
  void _previousState;
  void _formData;

  const permission = await getPermission("Agent", "Delete");

  if (!permission.allowed) {
    return { formError: "You do not have permission to delete agents." };
  }

  if (!isPositiveId(id)) {
    return { formError: "Invalid agent." };
  }

  const where = {
    AND: [
      { agent_id: id },
      ...(permission.where ? [permission.where] : []),
    ],
  };
  const record = await prisma.agent.findFirst({
    where,
    select: { full_name: true },
  });

  if (!record) {
    return {
      formError:
        "This agent was not found or you do not have permission to delete it.",
    };
  }

  const [leaseCount, accountCount] = await Promise.all([
    prisma.lease.count({ where: { agent_id: id } }),
    prisma.userAccount.count({ where: { agent_id: id } }),
  ]);
  const referenceMessage = referenceDeleteMessage(
    "agent",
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
    const result = await prisma.agent.deleteMany({ where });

    if (result.count === 0) {
      return {
        formError:
          "This agent was not found or you do not have permission to delete it.",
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
