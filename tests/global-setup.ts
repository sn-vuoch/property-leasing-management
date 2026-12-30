import { execFileSync } from "node:child_process";
import path from "node:path";

import { Client } from "pg";

import {
  assertSafeTestDatabaseUrl,
  getTestDatabaseUrl,
} from "./support/test-database";

/**
 * Prepare the disposable database once per test run. Existing migrations are
 * applied so the tests run against the real CHECK and exclusion constraints.
 */
export default async function setup() {
  const databaseUrl = getTestDatabaseUrl();
  const url = assertSafeTestDatabaseUrl(databaseUrl);
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const client = new Client({ connectionString: databaseUrl });

  try {
    await client.connect();
  } catch {
    throw new Error(
      `Could not connect to the test database "${databaseName}". Create that separate database and check TEST_DATABASE_URL before running tests.`,
    );
  } finally {
    await client.end().catch(() => {});
  }

  try {
    execFileSync(
      process.execPath,
      [
        path.resolve("node_modules/prisma/build/index.js"),
        "migrate",
        "deploy",
        "--config",
        "prisma7.config.ts",
      ],
      {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: databaseUrl },
        stdio: "pipe",
      },
    );
  } catch {
    throw new Error(
      `Could not apply migrations to the test database "${databaseName}". Check that PostgreSQL is running and the test database user can create tables and extensions.`,
    );
  }
}
