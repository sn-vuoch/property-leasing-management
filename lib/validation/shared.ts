import { z } from "zod";

import { isValidDateOnly, isValidMonthOnly } from "@/lib/dates";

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

export function requiredId(label: string) {
  const invalidMessage = `Select a valid ${label.toLowerCase()}.`;

  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .regex(/^[1-9]\d*$/, invalidMessage)
    .transform((value) => Number(value))
    .refine((value) => Number.isSafeInteger(value), invalidMessage);
}

export function optionalInteger(maxValue: number, label: string) {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d+$/.test(value),
      `${label} must be a whole number.`,
    )
    .transform((value) => (value === "" ? null : Number(value)))
    .refine(
      (value) =>
        value === null || (Number.isSafeInteger(value) && value <= maxValue),
      `${label} must be a whole number no greater than ${maxValue.toLocaleString("en-US")}.`,
    );
}

function optionalDecimalWithAllowZero(
  maxValue: number,
  label: string,
  allowZero: boolean,
) {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d+(?:\.\d{1,2})?$/.test(value),
      `${label} must be a number with up to 2 decimal places.`,
    )
    .refine((value) => {
      if (value === "") {
        return true;
      }

      const number = Number(value);

      return (
        Number.isFinite(number) &&
        (allowZero ? number >= 0 : number > 0) &&
        number <= maxValue
      );
    }, `${label} must be ${allowZero ? "0 or greater" : "greater than 0"} and no more than ${maxValue.toFixed(2)}.`)
    .transform((value) => (value === "" ? null : value));
}

export function optionalDecimal(maxValue: number, label: string) {
  return optionalDecimalWithAllowZero(maxValue, label, false);
}

export function optionalNonNegativeDecimal(maxValue: number, label: string) {
  return optionalDecimalWithAllowZero(maxValue, label, true);
}

export function optionalMonth(label: string) {
  return z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidMonthOnly(value),
      `${label} must be a valid month.`,
    )
    .transform((value) => (value === "" ? null : value));
}

export function optionalId(label: string) {
  const invalidMessage = `Select a valid ${label.toLowerCase()}.`;

  return z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^[1-9]\d*$/.test(value),
      invalidMessage,
    )
    .transform((value) => (value === "" ? null : Number(value)))
    .refine(
      (value) => value === null || Number.isSafeInteger(value),
      invalidMessage,
    );
}

export const PASSWORD_MIN_LENGTH = 8;

export function requiredPassword() {
  return z
    .string()
    .min(1, "Password is required.")
    .min(
      PASSWORD_MIN_LENGTH,
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    )
    .max(255, "Password must be 255 characters or fewer.");
}

export function optionalPassword() {
  return z
    .string()
    .max(255, "Password must be 255 characters or fewer.")
    .refine(
      (value) => value === "" || value.length >= PASSWORD_MIN_LENGTH,
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    )
    .transform((value) => (value === "" ? null : value));
}
