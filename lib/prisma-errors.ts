import { Prisma } from "@/lib/generated/prisma/client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function addStrings(target: string[], value: unknown) {
  if (typeof value === "string") {
    target.push(value);
  } else if (Array.isArray(value)) {
    target.push(
      ...value.filter((item): item is string => typeof item === "string"),
    );
  }
}

function readTargets(meta: unknown): string[] | null {
  if (!isRecord(meta)) {
    return null;
  }

  const targets: string[] = [];

  // Some Prisma versions expose the conflicting columns directly.
  addStrings(targets, meta.target);

  // Prisma 7 with a driver adapter wraps the PostgreSQL error. The unique
  // index name (for example "Tenant_national_id_key") tells us which field
  // conflicted; the original message is a fallback for other adapter versions.
  if (isRecord(meta.driverAdapterError)) {
    const cause = meta.driverAdapterError.cause;

    if (isRecord(cause)) {
      if (isRecord(cause.constraint)) {
        addStrings(targets, cause.constraint.index);
      }

      addStrings(targets, cause.originalMessage);
    }
  }

  return targets.length > 0 ? targets : null;
}

function getErrorInfo(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }

  return {
    code: error.code,
    target: readTargets(error.meta),
  };
}

export function isUniqueConstraintError(error: unknown): boolean {
  return getErrorInfo(error)?.code === "P2002";
}

export function getUniqueField(
  error: unknown,
  fields: readonly string[],
): string | null {
  const info = getErrorInfo(error);

  if (!info || info.code !== "P2002" || !info.target) {
    return null;
  }

  return (
    fields.find((field) =>
      info.target?.some(
        (target) => target === field || target.includes(field),
      ),
    ) ?? null
  );
}

export function isForeignKeyConstraintError(error: unknown): boolean {
  return getErrorInfo(error)?.code === "P2003";
}
