import { z } from "zod";

export const permissionIdsSchema = z
  .array(
    z
      .string()
      .trim()
      .regex(/^[1-9]\d*$/, "Invalid permission selection.")
      .transform((value) => Number(value)),
  )
  .transform((ids) => Array.from(new Set(ids)))
  .refine(
    (ids) => ids.every((id) => Number.isSafeInteger(id)),
    "Invalid permission selection.",
  );
