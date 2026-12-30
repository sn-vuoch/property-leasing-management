import { z } from "zod";

import { isValidDateOnly } from "@/lib/dates";

const emailAddress = z.email();

export function requiredText(maxLength: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`);
}

export function optionalText(maxLength: number, label: string) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`)
    .transform((value) => (value === "" ? null : value));
}

export function requiredEmail(maxLength = 100) {
  return z
    .string()
    .trim()
    .min(1, "Email is required.")
    .max(maxLength, `Email must be ${maxLength} characters or fewer.`)
    .refine(
      (value) => emailAddress.safeParse(value).success,
      "Enter a valid email address.",
    );
}

export function optionalEmail(maxLength = 100) {
  return z
    .string()
    .trim()
    .max(maxLength, `Email must be ${maxLength} characters or fewer.`)
    .refine(
      (value) => value === "" || emailAddress.safeParse(value).success,
      "Enter a valid email address.",
    )
    .transform((value) => (value === "" ? null : value));
}

export function requiredDateOnly(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine(isValidDateOnly, `${label} must be a valid date.`);
}
