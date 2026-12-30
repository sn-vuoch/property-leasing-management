import { afterAll, beforeEach } from "vitest";

import { prisma } from "@/lib/prisma";

import { resetTestSession } from "./support/session";
import {
  APPLICATION_TABLES,
  assertSafeTestDatabaseUrl,
} from "./support/test-database";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL was not set to the test database.");
}

assertSafeTestDatabaseUrl(databaseUrl);

const tableList = APPLICATION_TABLES.map((table) => `"${table}"`).join(", ");

beforeEach(async () => {
  resetTestSession();
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`,
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
