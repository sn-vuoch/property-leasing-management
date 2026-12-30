import type { FormState } from "@/lib/form-state";

import { RedirectError } from "../mocks/next-navigation";

export function makeFormData(
  values: Record<string, string | string[]>,
): FormData {
  const formData = new FormData();

  for (const [name, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        formData.append(name, item);
      }
    } else {
      formData.append(name, value);
    }
  }

  return formData;
}

export type ActionOutcome =
  | { redirectedTo: string; state: null }
  | { redirectedTo: null; state: FormState };

/**
 * Run a server action outside Next's request runtime. Actions redirect after a
 * successful write; the mock redirect throws so tests can assert that success
 * was reached without depending on the framework.
 */
export async function invokeServerAction(
  call: () => Promise<FormState>,
): Promise<ActionOutcome> {
  try {
    const state = await call();

    return { redirectedTo: null, state };
  } catch (error) {
    if (error instanceof RedirectError) {
      return { redirectedTo: error.destination, state: null };
    }

    throw error;
  }
}
