# Property Leasing Management

Database Systems course, Project 07. A Next.js (App Router, TypeScript) application for managing property types, owners, properties, tenants, agents, leases and rent payments.

Steps 1 and 2 of `PLAN.md` are complete: the Next.js app, the Prisma client, the PostgreSQL connection, the full database schema, and the initial migration with its constraints. Seed data, login, permissions, and CRUD screens are added in later steps.

## Stack

- Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS)
- PostgreSQL 16
- Prisma ORM 7.10.1 with the `@prisma/adapter-pg` driver adapter

## Setup

Prerequisites: Node.js 22.12+ (or 24+), npm, and a running PostgreSQL server. `prisma migrate dev` needs a role that can create a shadow database, and the migration enables the `btree_gist` extension.

1. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your local PostgreSQL database.

3. Apply the database schema and constraints.

   ```bash
   npx prisma migrate dev
   ```

   This creates the 11 application tables and runs the initial migration. The migration installs `btree_gist`, adds the CHECK constraints, and adds the exclusion constraint that prevents overlapping Active leases for the same property.

4. Start the development server and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

The home page runs `SELECT 1` through Prisma and reports whether the database is reachable.

## Database rules enforced in PostgreSQL

- No two Active leases for the same property may overlap. The migration adds an exclusion constraint on `property_id` and the inclusive date range `daterange(start_date, end_date, '[]')`, filtered to `lease_status = 'Active'`. It also applies when a Pending lease is updated to Active.
- CHECK constraints enforce the numeric ranges, allowed statuses and payment methods, the date rule on leases, the first-day rule for `rent_month`, and the rule that a UserAccount links to at most one owner, tenant or agent.
- Foreign keys use `ON DELETE RESTRICT`, so a record referenced by other records cannot be deleted.

Prisma cannot express CHECK or exclusion constraints in `schema.prisma`, so those constraints live in the SQL files under `prisma/migrations`. Continue using migrations (not `prisma db push`) and review new migration SQL so these constraints are preserved.

## Useful commands

- `npx prisma validate` — validate the Prisma schema.
- `npx prisma generate` — regenerate the Prisma client after a schema change.
- `npx prisma migrate status` — check whether migrations are applied.
- `npm run lint` — run ESLint.
- `npm run build` — create a production build.

## References

- [Next.js documentation](https://nextjs.org/docs)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Prisma ORM 7 Next.js guide](https://www.prisma.io/docs/guides/v7/frameworks/nextjs)
- [Prisma ORM 7: Unsupported database features](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/unsupported-database-features)
- [Next.js serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [PostgreSQL exclusion constraints](https://www.postgresql.org/docs/16/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION)
