"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import type { FormAction, FormState } from "@/lib/form-state";

import { secondaryLink } from "../_components/styles";

type UserFormValues = {
  username: string;
  role_id: string;
  owner_id: string;
  tenant_id: string;
  agent_id: string;
};

type UserFormProps = {
  action: FormAction;
  mode: "create" | "edit";
  roles: { role_id: number; role_name: string }[];
  owners: { owner_id: number; full_name: string }[];
  tenants: { tenant_id: number; full_name: string }[];
  agents: { agent_id: number; full_name: string }[];
  initialValues?: Partial<UserFormValues>;
  cancelHref: string;
};

const fieldClass =
  "mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:ring-zinc-800";

export function UserForm({
  action,
  mode,
  roles,
  owners,
  tenants,
  agents,
  initialValues,
  cancelHref,
}: UserFormProps) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    action,
    null,
  );
  const [values, setValues] = useState<UserFormValues>({
    username: initialValues?.username ?? "",
    role_id: initialValues?.role_id ?? "",
    owner_id: initialValues?.owner_id ?? "",
    tenant_id: initialValues?.tenant_id ?? "",
    agent_id: initialValues?.agent_id ?? "",
  });

  function updateField(name: keyof UserFormValues, value: string) {
    setValues((current) => {
      const next = { ...current, [name]: value };

      if (name === "owner_id" && value !== "") {
        next.tenant_id = "";
        next.agent_id = "";
      } else if (name === "tenant_id" && value !== "") {
        next.owner_id = "";
        next.agent_id = "";
      } else if (name === "agent_id" && value !== "") {
        next.owner_id = "";
        next.tenant_id = "";
      }

      return next;
    });
  }

  const linksError = state?.fieldErrors?.links;
  const ownerDescription = [
    state?.fieldErrors?.owner_id ? "field-owner_id-error" : null,
    linksError ? "field-links-error" : null,
    "field-links-help",
  ]
    .filter(Boolean)
    .join(" ");
  const tenantDescription = [
    state?.fieldErrors?.tenant_id ? "field-tenant_id-error" : null,
    linksError ? "field-links-error" : null,
    "field-links-help",
  ]
    .filter(Boolean)
    .join(" ");
  const agentDescription = [
    state?.fieldErrors?.agent_id ? "field-agent_id-error" : null,
    linksError ? "field-links-error" : null,
    "field-links-help",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <form action={formAction} className="space-y-5">
      {state?.formError ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.formError}
        </p>
      ) : null}

      <div>
        <label
          htmlFor="field-username"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          Username
          <span className="text-red-600" aria-hidden="true">
            {" *"}
          </span>
        </label>
        <input
          id="field-username"
          name="username"
          type="text"
          required
          maxLength={50}
          autoComplete="username"
          value={values.username}
          onChange={(event) => updateField("username", event.target.value)}
          aria-invalid={state?.fieldErrors?.username ? true : undefined}
          aria-describedby={
            state?.fieldErrors?.username ? "field-username-error" : undefined
          }
          className={fieldClass}
        />
        {state?.fieldErrors?.username ? (
          <p
            id="field-username-error"
            className="mt-1.5 text-sm text-red-700 dark:text-red-400"
          >
            {state.fieldErrors.username}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="field-password"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          {mode === "create" ? "Password" : "New password"}
          {mode === "create" ? (
            <span className="text-red-600" aria-hidden="true">
              {" *"}
            </span>
          ) : (
            <span className="font-normal text-zinc-400"> (optional)</span>
          )}
        </label>
        <input
          id="field-password"
          name="password"
          type="password"
          required={mode === "create"}
          minLength={8}
          maxLength={255}
          autoComplete="new-password"
          placeholder={
            mode === "edit" ? "Leave blank to keep the current password" : undefined
          }
          aria-invalid={state?.fieldErrors?.password ? true : undefined}
          aria-describedby={
            state?.fieldErrors?.password ? "field-password-error" : undefined
          }
          className={fieldClass}
        />
        <p className="mt-1.5 text-xs text-zinc-500">
          Use at least 8 characters.
          {mode === "edit"
            ? " Leave this blank to keep the current password."
            : ""}
        </p>
        {state?.fieldErrors?.password ? (
          <p
            id="field-password-error"
            className="mt-1.5 text-sm text-red-700 dark:text-red-400"
          >
            {state.fieldErrors.password}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="field-role_id"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          Role
          <span className="text-red-600" aria-hidden="true">
            {" *"}
          </span>
        </label>
        <select
          id="field-role_id"
          name="role_id"
          required
          value={values.role_id}
          onChange={(event) => updateField("role_id", event.target.value)}
          aria-invalid={state?.fieldErrors?.role_id ? true : undefined}
          aria-describedby={
            state?.fieldErrors?.role_id ? "field-role_id-error" : undefined
          }
          className={fieldClass}
        >
          <option value="">Select a role</option>
          {roles.map((role) => (
            <option key={role.role_id} value={String(role.role_id)}>
              {role.role_name}
            </option>
          ))}
        </select>
        {state?.fieldErrors?.role_id ? (
          <p
            id="field-role_id-error"
            className="mt-1.5 text-sm text-red-700 dark:text-red-400"
          >
            {state.fieldErrors.role_id}
          </p>
        ) : null}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Linked record{" "}
          <span className="font-normal text-zinc-400">(optional)</span>
        </legend>
        <p
          id="field-links-help"
          className="mt-1 text-xs leading-5 text-zinc-500"
        >
          Own-scope permissions use the linked record. Link the account to at
          most one owner, tenant or agent.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="field-owner_id"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Owner
            </label>
            <select
              id="field-owner_id"
              name="owner_id"
              value={values.owner_id}
              onChange={(event) =>
                updateField("owner_id", event.target.value)
              }
              aria-invalid={state?.fieldErrors?.owner_id ? true : undefined}
              aria-describedby={ownerDescription}
              className={fieldClass}
            >
              <option value="">Not linked</option>
              {owners.map((owner) => (
                <option key={owner.owner_id} value={String(owner.owner_id)}>
                  {owner.full_name}
                </option>
              ))}
            </select>
            {state?.fieldErrors?.owner_id ? (
              <p
                id="field-owner_id-error"
                className="mt-1.5 text-sm text-red-700 dark:text-red-400"
              >
                {state.fieldErrors.owner_id}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="field-tenant_id"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Tenant
            </label>
            <select
              id="field-tenant_id"
              name="tenant_id"
              value={values.tenant_id}
              onChange={(event) =>
                updateField("tenant_id", event.target.value)
              }
              aria-invalid={state?.fieldErrors?.tenant_id ? true : undefined}
              aria-describedby={tenantDescription}
              className={fieldClass}
            >
              <option value="">Not linked</option>
              {tenants.map((tenant) => (
                <option key={tenant.tenant_id} value={String(tenant.tenant_id)}>
                  {tenant.full_name}
                </option>
              ))}
            </select>
            {state?.fieldErrors?.tenant_id ? (
              <p
                id="field-tenant_id-error"
                className="mt-1.5 text-sm text-red-700 dark:text-red-400"
              >
                {state.fieldErrors.tenant_id}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="field-agent_id"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Agent
            </label>
            <select
              id="field-agent_id"
              name="agent_id"
              value={values.agent_id}
              onChange={(event) => updateField("agent_id", event.target.value)}
              aria-invalid={state?.fieldErrors?.agent_id ? true : undefined}
              aria-describedby={agentDescription}
              className={fieldClass}
            >
              <option value="">Not linked</option>
              {agents.map((agent) => (
                <option key={agent.agent_id} value={String(agent.agent_id)}>
                  {agent.full_name}
                </option>
              ))}
            </select>
            {state?.fieldErrors?.agent_id ? (
              <p
                id="field-agent_id-error"
                className="mt-1.5 text-sm text-red-700 dark:text-red-400"
              >
                {state.fieldErrors.agent_id}
              </p>
            ) : null}
          </div>
        </div>
        {linksError ? (
          <p
            id="field-links-error"
            className="mt-2 text-sm text-red-700 dark:text-red-400"
          >
            {linksError}
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {isPending
            ? "Saving..."
            : mode === "create"
              ? "Create user"
              : "Save changes"}
        </button>
        <Link href={cancelHref} className={secondaryLink}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
