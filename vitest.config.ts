import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

import {
  assertSafeTestDatabaseUrl,
  getTestDatabaseUrl,
} from "./tests/support/test-database";

const root = path.dirname(fileURLToPath(import.meta.url));
const testDatabaseUrl = getTestDatabaseUrl();
const testDatabase = assertSafeTestDatabaseUrl(testDatabaseUrl);
let developmentDatabase: URL | null = null;

if (process.env.DATABASE_URL) {
  try {
    developmentDatabase = new URL(process.env.DATABASE_URL);
  } catch {
    developmentDatabase = null;
  }
}

if (
  developmentDatabase &&
  developmentDatabase.pathname === testDatabase.pathname &&
  developmentDatabase.host === testDatabase.host
) {
  throw new Error(
    "TEST_DATABASE_URL must not point at the same database as DATABASE_URL.",
  );
}

// Next.js normally loads DATABASE_URL. In tests this must be the test URL
// before any page, action or Prisma module is imported.
process.env.DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@\/auth$/,
        replacement: path.join(root, "tests/mocks/auth.ts"),
      },
      {
        find: /^next\/navigation$/,
        replacement: path.join(root, "tests/mocks/next-navigation.ts"),
      },
      {
        find: /^next\/cache$/,
        replacement: path.join(root, "tests/mocks/next-cache.ts"),
      },
      {
        find: "@",
        replacement: root,
      },
    ],
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/global-setup.ts",
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    maxWorkers: 1,
    env: {
      DATABASE_URL: testDatabaseUrl,
    },
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
