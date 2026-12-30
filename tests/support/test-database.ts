import { config } from "dotenv";

/**
 * Tables used by the application. Tests truncate exactly these tables and
 * leave Prisma's migration history untouched.
 */
export const APPLICATION_TABLES = [
  "PropertyType",
  "Owner",
  "Property",
  "Tenant",
  "Agent",
  "Lease",
  "Payment",
  "Role",
  "Permission",
  "RolePermission",
  "UserAccount",
] as const;

export function assertSafeTestDatabaseUrl(rawUrl: string): URL {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("TEST_DATABASE_URL is not a valid PostgreSQL URL.");
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("TEST_DATABASE_URL must use the postgres protocol.");
  }

  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));

  if (!database.endsWith("_test")) {
    throw new Error(
      "Refusing to run destructive tests: the test database name must end in \"_test\".",
    );
  }

  return url;
}

/**
 * Read the explicit test URL from the environment (or the ignored .env file).
 * There is deliberately no fallback to DATABASE_URL.
 */
export function getTestDatabaseUrl(): string {
  config({ path: ".env", quiet: true });

  const value = process.env.TEST_DATABASE_URL?.trim();

  if (!value) {
    throw new Error(
      [
        "TEST_DATABASE_URL is not set.",
        "Create a separate PostgreSQL database whose name ends in \"_test\",",
        "then set TEST_DATABASE_URL (for example in .env) and run the tests again.",
      ].join(" "),
    );
  }

  assertSafeTestDatabaseUrl(value);

  return value;
}
