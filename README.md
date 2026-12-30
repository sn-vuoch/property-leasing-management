# Property Leasing Management

Database Systems course, Project 07. A Next.js (App Router, TypeScript) application for managing property types, owners, properties, tenants, agents, leases and rent payments.

Steps 1–4 of `PLAN.md` are complete: the Next.js app, the Prisma client, the PostgreSQL connection, the full database schema with its constraints, an idempotent seed, and Auth.js Credentials login/logout with a server-side permission helper. CRUD screens and admin management are added in later steps.

## Stack

- Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS)
- PostgreSQL 16
- Prisma ORM 7.10.1 with the `@prisma/adapter-pg` driver adapter
- Auth.js (`next-auth` 5.0.0-beta.32) Credentials provider with JWT sessions
- bcryptjs for bcrypt password hashing (used by both the seed and login)
- Zod for server-side input validation

## Setup

Prerequisites: Node.js 22.12+ (or 24+), npm, and a running PostgreSQL server. `prisma migrate dev` needs a role that can create a shadow database, and the migration enables the `btree_gist` extension.

1. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your local PostgreSQL database, generate `AUTH_SECRET` with `openssl rand -base64 32`, and keep `AUTH_TRUST_HOST=true` for local development. `.env` is gitignored; never commit the real secret.

3. Apply the database schema and constraints.

   ```bash
   npx prisma migrate dev
   ```

   This creates the 11 application tables and runs the initial migration. The migration installs `btree_gist`, adds the CHECK constraints, and adds the exclusion constraint that prevents overlapping Active leases for the same property.

4. Seed the demo data.

   ```bash
   npx prisma db seed
   ```

   The seed is idempotent: re-running it updates or adds the demo records but does not delete other data. It creates 4 roles, 53 permissions, 64 role grants, 7 accounts, 3 owners, 3 tenants, 3 agents, 3 property types, 5 properties, 6 leases (Active, Expired, Pending, and Terminated, including back-to-back leases on one property), and 12 payments.

5. Start the development server and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

You will be redirected to `/login`. Sign in with one of the demo accounts below. After signing in, the home page runs `SELECT 1` through Prisma and reports whether the database is reachable.

If you regenerate the Prisma client after a schema change, restart `npm run dev`. A long-running dev server can keep the previous client instance.

## Demo accounts

All demo accounts use the local demo password `Password123!`. Only the bcrypt hashes are stored in the database; these credentials are for local development and demonstration only.

| Username | Role | Linked record | Active |
|---|---|---|---|
| `admin` | Admin | none | yes |
| `agent1` | Agent | Agent 1 (Dara Sok) | yes |
| `agent2` | Agent | Agent 2 (Sokheng Chea) | no |
| `owner1` | Owner | Owner 1 (Sokha Chan) | yes |
| `owner2` | Owner | Owner 2 (Dara Lim) | yes |
| `tenant1` | Tenant | Tenant 1 (Sophea Meas) | yes |
| `tenant2` | Tenant | Tenant 2 (Vannak Chhorn) | yes |

`agent2` is deliberately inactive so that inactive-account login can be tested. The second Owner and Tenant accounts (and the second Agent account) are seeded for the permission-scope checks in later steps.

## Authentication and permissions

- [auth.ts](auth.ts) configures Auth.js with the Credentials provider (username and password). Passwords are verified with bcryptjs against `UserAccount.password_hash`; inactive accounts are rejected. Sessions are JWT-based and use no Auth.js database adapter tables.
- `/login` is the public sign-in page. The `app/(protected)` route group requires a session and renders the signed-in username with a Sign out button; `/` redirects to `/login` when logged out. The JWT callback re-checks `is_active` on access, so deactivated users lose access with existing sessions.
- Later business reads and writes must call `getPermission(resource, action)` from [lib/permissions.ts](lib/permissions.ts) on the server rather than relying on hidden buttons. It returns `allowed`, `scope`, the Prisma `where` filter for `Own` scope, and the account's linked owner/tenant/agent ids. It reads the role's permissions from PostgreSQL on every call, so Admin changes take effect immediately.
- Own-scope filters use the linked record: Owner → Owner/Property `{ owner_id }`, Lease `{ property: { owner_id } }`, Payment `{ lease: { property: { owner_id } } }`; Tenant → Tenant `{ tenant_id }`, Lease `{ tenant_id }`, Payment `{ lease: { tenant_id } }`; Agent → Lease `{ agent_id }`, Payment `{ lease: { agent_id } }`. All-scope access has `where: null`, and All takes precedence over Own if both are granted.
- The session contains only the account id and name, never the role or permission list. The permission logic lives in [lib/permission-core.ts](lib/permission-core.ts) so it can be tested without a request context.

## Database rules enforced in PostgreSQL

- No two Active leases for the same property may overlap. The migration adds an exclusion constraint on `property_id` and the inclusive date range `daterange(start_date, end_date, '[]')`, filtered to `lease_status = 'Active'`. It also applies when a Pending lease is updated to Active.
- CHECK constraints enforce the numeric ranges, allowed statuses and payment methods, the date rule on leases, the first-day rule for `rent_month`, and the rule that a UserAccount links to at most one owner, tenant or agent.
- Foreign keys use `ON DELETE RESTRICT`, so a record referenced by other records cannot be deleted.

Prisma cannot express CHECK or exclusion constraints in `schema.prisma`, so those constraints live in the SQL files under `prisma/migrations`. Continue using migrations (not `prisma db push`) and review new migration SQL so these constraints are preserved.

## Useful commands

- `npx prisma validate` — validate the Prisma schema.
- `npx prisma generate` — regenerate the Prisma client after a schema change.
- `npx prisma migrate status` — check whether migrations are applied.
- `npx prisma db seed` — populate or refresh the demo data.
- `npm run lint` — run ESLint.
- `npm run build` — create a production build.

## References

- [Next.js documentation](https://nextjs.org/docs)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Prisma ORM 7 Next.js guide](https://www.prisma.io/docs/guides/v7/frameworks/nextjs)
- [Prisma ORM 7: Unsupported database features](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/unsupported-database-features)
- [Prisma ORM 7: Seeding](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- [Auth.js Credentials provider](https://authjs.dev/getting-started/authentication/credentials)
- [Auth.js custom sign-in page](https://authjs.dev/guides/pages/signin)
- [Auth.js extending the session](https://authjs.dev/guides/extending-the-session)
- [Auth.js environment variables and deployment](https://authjs.dev/getting-started/deployment)
- [Zod documentation](https://zod.dev)
- [Next.js serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [PostgreSQL exclusion constraints](https://www.postgresql.org/docs/16/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION)
