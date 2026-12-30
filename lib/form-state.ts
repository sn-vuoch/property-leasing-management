import type { ZodError } from "zod";

/**
 * State returned by the CRUD form actions. Returning the submitted text lets
 * the form keep its values when validation or a friendly database error fails.
 */
export type FormState = {
  formError?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
} | null;

export type FormAction = (
  previousState: FormState,
  formData: FormData,
) => Promise<FormState>;

export function getFormValue(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === "string" ? value : "";
}

function fieldErrorsFromZod(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const [field] = issue.path;

    if (typeof field !== "string" || fieldErrors[field]) {
      continue;
    }

    fieldErrors[field] = issue.message;
  }

  return fieldErrors;
}

export function invalidFormState(
  error: ZodError,
  values: Record<string, string>,
): FormState {
  const fieldErrors = fieldErrorsFromZod(error);

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  return {
    formError: error.issues[0]?.message ?? "Please check the form.",
    values,
  };
}
