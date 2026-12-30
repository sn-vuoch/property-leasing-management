import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Home() {
  let databaseConnected = false;

  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseConnected = true;
  } catch (error) {
    console.error("Database connection check failed:", error);
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-6 py-16 font-sans dark:bg-black">
      <section className="w-full max-w-xl rounded-2xl border border-black/[.08] bg-white p-10 shadow-sm dark:border-white/[.145] dark:bg-zinc-950">
        <p className="text-sm font-medium uppercase tracking-widest text-zinc-500">
          Database Systems · Project 07
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Property Leasing Management
        </h1>
        <p className="mt-3 text-base leading-7 text-zinc-600 dark:text-zinc-400">
          Manage properties, owners, tenants, agents, leases and rent payments.
        </p>
        <div className="mt-8 flex items-center gap-2 text-sm">
          <span
            className={`inline-block size-2.5 rounded-full ${
              databaseConnected ? "bg-emerald-500" : "bg-red-500"
            }`}
          />
          <span
            className={
              databaseConnected
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-red-700 dark:text-red-400"
            }
          >
            {databaseConnected
              ? "Database connected"
              : "Database not reachable"}
          </span>
        </div>
        <p className="mt-6 text-sm text-zinc-500">
          This is the Step 1 connectivity check. The login and CRUD pages come
          in later steps.
        </p>
      </section>
    </main>
  );
}
