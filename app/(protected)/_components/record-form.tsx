"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { FormAction, FormState } from "@/lib/form-state";

import { secondaryLink } from "./styles";

export type RecordFormField = {
  name: string;
  label: string;
  type:
    | "text"
    | "email"
    | "tel"
    | "date"
    | "month"
    | "textarea"
    | "number"
    | "select";
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
};

type RecordFormProps = {
  action: FormAction;
  fields: RecordFormField[];
  initialValues?: Record<string, string>;
  submitLabel: string;
  cancelHref: string;
};

const fieldClass =
  "mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:ring-zinc-800";

export function RecordForm({
  action,
  fields,
  initialValues = {},
  submitLabel,
  cancelHref,
}: RecordFormProps) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    action,
    null,
  );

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

      {fields.map((field) => {
        const id = `field-${field.name}`;
        const error = state?.fieldErrors?.[field.name];
        const value = state?.values?.[field.name] ?? initialValues[field.name] ?? "";
        const errorId = error ? `${id}-error` : undefined;
        const commonProps = {
          id,
          name: field.name,
          required: field.required,
          disabled: field.disabled,
          defaultValue: value,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": errorId,
        };

        return (
          <div key={field.name}>
            <label
              htmlFor={id}
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              {field.label}
              {field.required ? (
                <span className="text-red-600" aria-hidden="true">
                  {" *"}
                </span>
              ) : (
                <span className="font-normal text-zinc-400">
                  {" (optional)"}
                </span>
              )}
            </label>

            {field.type === "select" ? (
              <select {...commonProps} className={fieldClass}>
                {field.required || field.placeholder ? (
                  <option value="">
                    {field.placeholder ?? "Select an option"}
                  </option>
                ) : null}
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                {...commonProps}
                rows={3}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                className={fieldClass}
              />
            ) : (
              <input
                {...commonProps}
                type={field.type}
                maxLength={
                  field.type === "number" ? undefined : field.maxLength
                }
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                min={field.type === "number" ? field.min : undefined}
                max={field.type === "number" ? field.max : undefined}
                step={field.type === "number" ? field.step : undefined}
                className={fieldClass}
              />
            )}

            {error ? (
              <p
                id={errorId}
                className="mt-1.5 text-sm text-red-700 dark:text-red-400"
              >
                {error}
              </p>
            ) : null}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
        <Link href={cancelHref} className={secondaryLink}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
