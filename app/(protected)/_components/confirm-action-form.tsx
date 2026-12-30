"use client";

import { useActionState } from "react";

import type { FormAction, FormState } from "@/lib/form-state";

type ConfirmActionFormProps = {
  action: FormAction;
  confirmMessage: string;
  label: string;
  pendingLabel?: string;
};

export function ConfirmActionForm({
  action,
  confirmMessage,
  label,
  pendingLabel = "Working...",
}: ConfirmActionFormProps) {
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
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {isPending ? pendingLabel : label}
        </button>
      </form>
      {state?.formError ? (
        <p
          role="alert"
          className="max-w-xs text-sm text-red-700 dark:text-red-400"
        >
          {state.formError}
        </p>
      ) : null}
    </div>
  );
}
