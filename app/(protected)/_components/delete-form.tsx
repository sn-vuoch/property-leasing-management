"use client";

import { useActionState } from "react";

import type { FormAction, FormState } from "@/lib/form-state";

type DeleteFormProps = {
  action: FormAction;
  confirmMessage: string;
};

export function DeleteForm({ action, confirmMessage }: DeleteFormProps) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    action,
    null,
  );

  return (
    <div className="space-y-1.5">
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(confirmMessage)) {
            event.preventDefault();
          }
        }}
      >
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
        >
          {isPending ? "Deleting..." : "Delete"}
        </button>
      </form>
      {state?.formError ? (
        <p role="alert" className="max-w-xs text-sm text-red-700 dark:text-red-400">
          {state.formError}
        </p>
      ) : null}
    </div>
  );
}
