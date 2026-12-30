# Property Leasing Management

Database Systems course, Project 07. A Next.js (App Router, TypeScript) application for managing property types, owners, properties, tenants, agents, leases and rent payments.

Steps 1–10 of `PLAN.md` are complete: the Next.js app, the Prisma client, the PostgreSQL connection, the full database schema with its constraints, an idempotent seed, Auth.js Credentials login/logout with a server-side permission helper, CRUD screens for property types, owners, tenants, agents, properties, leases and payments, activation/termination, Admin screens for users, roles and role permissions, an authorization review backed by automated tests, and this documented test report.

## Stack

- Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS)
- Node.js 24 LTS (pinned in [.nvmrc](.nvmrc))
- PostgreSQL 16
- Prisma ORM 7.10.1 with the `@prisma/adapter-pg` driver adapter
- Auth.js (`next-auth` 5.0.0-beta.32) Credentials provider with JWT sessions
- bcryptjs for bcrypt password hashing (used by both the seed and login)
- Zod for server-side input validation
- Vitest 4 for automated server-side and database tests

## Quick start with Docker (recommended for teammates)

This path needs Node.js 24 LTS and Docker Desktop (or Docker Engine with the Compose plugin). It avoids installing PostgreSQL and creates both the application and test databases. If you use nvm, run `nvm use` in the project root to select the pinned Node version. If Docker is unavailable, use the existing-PostgreSQL instructions below.

1. Clone the repository and enter its directory.

   ```bash
   git clone https://github.com/<your-github-username>/<repository-name>.git
   cd <repository-name>
   ```

2. Create the environment file, then replace the placeholder `AUTH_SECRET` with a generated value.

   ```bash
   cp .env.example .env
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

   Open `.env` and paste the generated value into `AUTH_SECRET`. Do not commit `.env`.

3. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

4. Start the database, apply the committed migration, and seed the demo data.

   ```bash
   npm run db:start
   npm run db:setup
   ```

   `db:start` starts PostgreSQL 16 on `127.0.0.1:5433` and waits for it to be healthy. On the first start it creates both `property_leasing_management_db` and the disposable `property_leasing_management_db_test`. The Docker credentials are local-only. `db:setup` runs `prisma migrate deploy` and the idempotent seed.

5. Start the development server and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

You will be redirected to `/login`. Sign in with one of the demo accounts below. After signing in, the home page runs `SELECT 1` through Prisma and reports whether the database is reachable.

The environment variables are:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string for the application database. `.env.example` points at the Docker database. |
| `AUTH_SECRET` | Yes | Auth.js signing/encryption secret. Replace the placeholder in `.env`. |
| `AUTH_TRUST_HOST` | Yes locally | Set to `true` to let Auth.js trust the local request host. |
| `TEST_DATABASE_URL` | Tests only | Separate disposable database; its name must end in `_test`. `.env.example` points at the Docker test database. |

Run the tests once the database is running:

```bash
npm test
```

To stop the database without deleting its data, run `npm run db:stop`. To delete the Docker volumes and start over, run `docker compose down -v`, then repeat step 4.

### Teammate smoke checks

- Sign in as `admin` and open every resource from the navigation.
- Sign in as `tenant1`; only that tenant's rows appear on the Tenants, Leases and Payments lists. Sign in as `owner1` and `agent1` to compare their scoped lists.
- Run `npm test`; the expected result is 7 test files and 122 passing tests. The [test report](#test-report) lists the expected and observed behavior for each area.

## Setup with your own PostgreSQL server

Use this instead of Docker if PostgreSQL is already installed. The migration enables the `btree_gist` extension, so the database user must be allowed to install extensions.

1. Create the application database and, if you will run the tests, the disposable test database.

   ```bash
   createdb property_leasing_management_db
   createdb property_leasing_management_db_test
   ```

2. Copy `.env.example` to `.env`, generate and set `AUTH_SECRET`, and change `DATABASE_URL` and `TEST_DATABASE_URL` to your local PostgreSQL user, password, port and database names. The test database name must end in `_test`. Do not commit `.env`.

3. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

4. Apply the committed migration and seed the demo data.

   ```bash
   npm run db:setup
   ```

   This applies the schema, installs `btree_gist`, adds the CHECK constraints, adds the exclusion constraint that prevents overlapping Active leases, and runs the seed. The seed is idempotent: re-running it updates or adds the demo records but does not delete other data. It creates 4 roles, 53 permissions, 64 role grants, 7 accounts, 3 owners, 3 tenants, 3 agents, 3 property types, 5 properties, 6 leases (Active, Expired, Pending, and Terminated, including back-to-back leases on one property), and 12 payments. Use `npx prisma migrate dev` only when you are changing the Prisma schema.

5. Start the development server and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

To check a production-style build locally:

```bash
npm run build
npm run start
```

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

`agent2` is deliberately inactive so that inactive-account login can be tested. The second Owner and Tenant accounts (and the second Agent account) are seeded for the permission and Own-scope checks.

## Authentication and permissions

- [auth.ts](auth.ts) configures Auth.js with the Credentials provider (username and password). Passwords are verified with bcryptjs against `UserAccount.password_hash`; inactive accounts are rejected. Sessions are JWT-based and use no Auth.js database adapter tables.
- `/login` is the public sign-in page. The `app/(protected)` route group requires a session and renders the signed-in username with a Sign out button; `/` redirects to `/login` when logged out. The JWT callback re-checks `is_active` on access, so deactivated users lose access with existing sessions.
- Business reads and writes call `getPermission(resource, action)` from [lib/permissions.ts](lib/permissions.ts) on the server rather than relying on hidden buttons. It returns `allowed`, `scope`, the Prisma `where` filter for `Own` scope, and the account's linked owner/tenant/agent ids. It reads the role's permissions from PostgreSQL on every call, so Admin changes take effect immediately.
- Own-scope filters use the linked record: Owner → Owner/Property `{ owner_id }`, Lease `{ property: { owner_id } }`, Payment `{ lease: { property: { owner_id } } }`; Tenant → Tenant `{ tenant_id }`, Lease `{ tenant_id }`, Payment `{ lease: { tenant_id } }`; Agent → Lease `{ agent_id }`, Payment `{ lease: { agent_id } }`. All-scope access has `where: null`, and All takes precedence over Own if both are granted.
- The session contains only the account id and name, never the role or permission list. The permission logic lives in [lib/permission-core.ts](lib/permission-core.ts) so it can be tested without a request context.

## Simple CRUD screens

Property types, owners, tenants and agents use the same route pattern:

| Record | List | Create | Edit |
|---|---|---|---|
| PropertyType | `/property-types` | `/property-types/new` | `/property-types/[id]/edit` |
| Owner | `/owners` | `/owners/new` | `/owners/[id]/edit` |
| Tenant | `/tenants` | `/tenants/new` | `/tenants/[id]/edit` |
| Agent | `/agents` | `/agents/new` | `/agents/[id]/edit` |

Delete is a confirmed button on each list row, not a separate page. The navigation shows links for resources the signed-in user may read; typing another URL still reaches a server-side permission check.

- **Reads:** list pages require `Read` and apply the helper's `where` filter, so an Owner sees only their own Owner row and a Tenant sees only their own Tenant row.
- **Writes:** New pages require `Create`. Edit pages require `Read` and `Update`, and fetch the target with both scope filters. Update and delete actions re-check their permission and include the scope filter in the update/delete query itself, so an ID typed into the URL cannot bypass the scope.
- **Validation:** Zod schemas in `lib/validation/` enforce required fields, database column lengths, email format and a real calendar date for an Agent hire date. Optional blank Owner/Tenant email is stored as `NULL`. The database's unique constraints reject duplicates; the action turns Prisma `P2002` errors into a field-level message.
- **Delete protection:** before deleting, each action counts the rows that still reference the record. PropertyType checks properties; Owner checks properties and user accounts; Tenant and Agent check leases and user accounts. A non-zero count returns a message such as “Cannot delete "Sokha Chan" because 1 property and 1 user account still reference this owner.” A foreign-key error (`P2003`) is also caught as a race-safe fallback.
- **Dates:** Agent hire dates are stored and displayed as UTC date-only values through `lib/dates.ts`, so the day does not shift between the list, edit form and database.

The Step 5 server actions live in `app/(protected)/<resource>/actions.ts`; shared form controls are in `app/(protected)/_components/`. No new external code was used for these screens.

## Properties

Properties use `/properties` (list), `/properties/new` and `/properties/[id]/edit`, with a confirmed Delete button on each list row.

- **Owner and type selection:** the new/edit form reads owners and property types on the server and renders them as selects. The form requires `Owner` Read and `PropertyType` Read in addition to the Property Create/Update permission so those lists are authorized in their own right. A submitted owner or type ID must be in the permitted option set.
- **Scopes:** the list applies the Property Read scope filter, so an Owner sees only properties whose `owner_id` is their linked Owner row. Agent sees all properties read-only; Tenant has no Property access. For a future `Own`-scope Property Create/Update permission, the owner select is limited to the linked owner and the action forces that owner ID, so an Own-scope user cannot create or transfer a property outside their scope.
- **Validation:** property code, owner, type, address and city are required. Bedrooms is an optional non-negative integer; area (maximum `999999.99`) and listed rent (maximum `99999999.99`) are optional positive decimals with at most 2 decimal places; status is optional `Available`, `Maintenance` or `Inactive`. Blank optional fields are stored as `NULL`. Decimal values stay as validated strings through Prisma and are displayed with two decimal places. A duplicate property code returns “A property with that code already exists.”
- **Property status:** `property_status` is a manually managed property status. Occupancy is not stored there and is not derived from leases in this step.
- **Delete protection:** a property with any lease cannot be deleted. The action counts its leases and returns a message such as “Cannot delete "PP-001" because 1 lease still references this property.” A foreign-key error (`P2003`) is caught as a race-safe fallback.

The Property screens are in `app/(protected)/properties/`, and the shared record form now supports select and number inputs.

## Leases and payments

Leases use `/leases`, `/leases/new`, `/leases/[id]/edit` and `/leases/[id]/terminate`, plus an Activate button on Pending rows. Payments use `/payments`, `/payments/new` and `/payments/[id]/edit`. Delete is a confirmed list-row button.

- **Lease status:** a new lease always starts as `Pending`; status is not an editable form field. Activate moves only Pending to Active. Terminate is available only for Active leases and sets both `lease_status = 'Terminated'` and `end_date` to the chosen date. The termination date must be strictly after the start date and not after the current end date. Expired remains a stored historical state; no automatic expiry job is added.
- **Overlap rule:** PostgreSQL's `lease_active_no_overlap` exclusion constraint remains the source of truth. The app catches the driver-adapter exclusion violation when a Pending lease is activated or an Active lease is edited into an overlapping interval, and shows a clear message instead of a database error.
- **Lease ownership and selectors:** list and write scopes come from the permission helper. Agent sees and edits only leases assigned to them, and the agent field is fixed and forced to their linked agent on create/update. Owner sees leases on their properties; Tenant sees their own leases. Lease create/edit loads property, tenant and agent selectors under their own Read permissions; Own-scope field restrictions follow the linked account (agent fixed, tenant fixed, or property limited to the owner's properties). A missing selector permission blocks the form.
- **Lease delete protection:** a lease with payments cannot be deleted. The action counts payments, returns a message pointing to termination, and leaves the record intact. A lease with no payments can be deleted by Admin. Agents have no Lease/Payment Delete permission.
- **Payments:** a lease can have several payments in the same rent month (partial payments). Payment forms require Lease Read for the lease selector and recheck the selected lease. For an Own-scope Payment write, the lease selector is restricted to leases matching the same agent/tenant/owner rule as Payment read access, so a payment cannot be created for or moved onto an inaccessible lease. `rent_month` is entered as `YYYY-MM` and stored as the first day of that month; blank optional values store `NULL`.
- **Validation:** lease start/end dates must be valid, with end after start. Rent and payment amount must be > 0 when supplied; deposit may be 0; all decimals allow at most 2 places and fit the column limits. Payment methods are `Cash`, `Bank Transfer` or `QR`.

Lease and Payment actions use the shared Prisma error, reference-message, date and form-state helpers. No new external code was added for these screens.

## Users, roles and permissions

Admin-only screens live at `/users` and `/roles`. A role's grants are configured at `/roles/[id]/permissions`; the Users and Roles navigation links and all controls are permission-gated.

- **User accounts:** `/users/new` and `/users/[id]/edit` manage username, role, optional Owner/Tenant/Agent link and password. Passwords are required on create, optional on edit (blank keeps the current hash), must be 8–255 characters and are hashed with bcryptjs; hashes and plain-text passwords are never shown. A new account starts active. An account may link to at most one Owner, Tenant or Agent, and each linked record can belong to only one account; duplicates and link conflicts are reported on the field.
- **Activation:** accounts are deactivated, not hard-deleted. Confirmed Activate/Deactivate controls live on the Users list. The signed-in Admin cannot deactivate their own account. Deactivation blocks new logins and invalidates an existing session on its next request because the JWT callback reloads `is_active` and the permission helper checks the active flag.
- **Roles:** `/roles`, `/roles/new` and `/roles/[id]/edit` create, rename and delete roles. New roles start without permissions. A role can be deleted only when no user accounts and no RolePermission grants reference it; otherwise the action returns the reference counts.
- **Role permission matrix:** `/roles/[id]/permissions` lists the Permission catalog grouped by resource and shows action/scope checkboxes. Saving compares the checked set with the current RolePermission rows, requires RolePermission Update plus Create for additions and Delete for removals, and applies the difference in one transaction. The Permission catalog itself is seeded and is not edited by this screen.
- **Immediate effect:** roles and permissions are not stored in the session. The permission helper reads current RolePermission rows from PostgreSQL on every server check, so a role change or permission removal applies to the affected user's next request without signing in again.

User, role and role-permission pages require their own Read/Create/Update/Delete permissions on the server; hiding a button is only presentation. No new external code was added for these screens.

## Database rules enforced in PostgreSQL

- No two Active leases for the same property may overlap. The migration adds an exclusion constraint on `property_id` and the inclusive date range `daterange(start_date, end_date, '[]')`, filtered to `lease_status = 'Active'`. It also applies when a Pending lease is updated to Active.
- CHECK constraints enforce the numeric ranges, allowed statuses and payment methods, the date rule on leases, the first-day rule for `rent_month`, and the rule that a UserAccount links to at most one owner, tenant or agent.
- Foreign keys use `ON DELETE RESTRICT`, so a record referenced by other records cannot be deleted.

Prisma cannot express CHECK or exclusion constraints in `schema.prisma`, so those constraints live in the SQL files under `prisma/migrations`. Continue using migrations (not `prisma db push`) and review new migration SQL so these constraints are preserved.

## Security review and automated tests

All 31 resource server actions were reviewed and are exercised by the test suite. Every one calls `getPermission` before reading or writing, and updates/deletes combine the row ID with the returned `Own` filter. The 29 protected resource page routes apply a server-side read guard; the dashboard is behind the session layout and shows only database connectivity, not resource data. List pages apply the read filter, and edit/terminate pages apply both Read and Update filters. An unfiltered ID cannot be used to pull another user's row.

The only public entry points are `/login`, the login server action and `/api/auth/[...nextauth]`, which is the Auth.js handler. They carry no resource data. Logout needs no resource permission. User accounts are deactivated rather than deleted, as required by business rule 5.

The tests use the real server actions, page components, Prisma client and PostgreSQL database. Only the request boundary is replaced: the session returned by `auth()`, Next's `redirect`/`notFound` functions and cache invalidation. Permissions are still read from database tables. The suite covers:

- all four default roles against the required permission matrix, including no grants, no linked record and inactive accounts;
- all 31 protected actions: anonymous and no-permission calls are refused without changing data, an authorized call succeeds, and each action is refused when only the permission it should require is withheld;
- CRUD for every resource with a screen, password hashing, role-permission changes, deletion protection and account deactivation;
- the real PostgreSQL Active-lease exclusion rule, inclusive boundaries, Pending-to-Active activation, Active date edits and the friendly action messages;
- Own-scope behavior for Agents, Owners and Tenants, including tampered IDs in forms and edit URLs.

### Running the tests

Tests need their own disposable PostgreSQL database. They truncate every application table, so the suite refuses to run unless the test database name ends in `_test`. It never falls back to `DATABASE_URL`.

With the Docker quick start, the test database already exists and `.env.example` already contains its `TEST_DATABASE_URL`. Make sure the container is running (start it with `npm run db:start` if needed), then run:

```bash
npm test
```

With your own PostgreSQL server, create and configure that database once:

1. Create the test database, for example:

   ```bash
   createdb property_leasing_management_db_test
   ```

2. Set `TEST_DATABASE_URL` in your ignored `.env` (or export it in the shell) to that database, using your PostgreSQL credentials. For example:

   ```dotenv
   TEST_DATABASE_URL="postgres://postgres:your_password@localhost:5432/property_leasing_management_db_test"
   ```

3. Run the tests:

   ```bash
   npm test
   ```

The test setup applies the existing Prisma migrations to the test database, so the CHECK and exclusion constraints are present. It does not run the demo seed; each test creates its own fixtures. Use `npm run test:watch` while changing authorization code.

## Test report

The table records the final verification run against the migrated database. The automated rows execute the real server actions and page components against PostgreSQL; only the Auth.js session and Next.js navigation/cache boundaries are replaced. They are server-side checks, not a substitute for the visual browser checks and screenshots.

| Test | Steps | Expected | Actual |
|---|---|---|---|
| Database and seed state | Run `npx prisma migrate status`, count the 11 application tables and `lease_active_no_overlap`, and count the seeded rows. | Migration is current; 11 application tables and the exclusion constraint exist; the demo seed counts match the seed description. | **Pass.** `Database schema is up to date!`; 11 tables and 1 `lease_active_no_overlap` constraint. Counts: 4 roles, 53 permissions, 64 role grants, 7 accounts, 3 property types, 3 owners, 3 tenants, 3 agents, 5 properties, 6 leases, 12 payments. |
| [Role and permission matrix](tests/permission-core.test.ts) | Run `npx vitest run tests/permission-core.test.ts`: check every resource/action for Admin, Agent, Owner and Tenant; query the Own filters; test missing grants, missing links, inactive accounts and All-plus-Own precedence. | Admin has CRUD All on all 11 resources; Agent has Read All on PropertyType, Owner and Property, CRU All on Tenant, and CRU Own on Lease and Payment; Owner has Read All on PropertyType and Read Own on Owner, Property, Lease and Payment; Tenant has Read Own on Tenant, Lease and Payment. Inactive or unlinked accounts and missing grants are denied. | **Pass.** 12/12 tests passed. Own filters returned only the linked agent, owner, tenant, property or lease rows. Removing and restoring a grant changed the next permission check without a restart. |
| [Server-action authorization](tests/action-authorization.test.ts) | Run `npx vitest run tests/action-authorization.test.ts`: call all 31 protected actions with no session, no grants, every permission except the one that action should require, and as Admin. | Refused calls return an error and change no rows; each action requires its intended resource/action; Admin can complete every action. | **Pass.** 66/66 tests passed. All anonymous, no-permission and “missing only the required permission” calls were refused with unchanged table counts; all Admin calls succeeded. |
| [CRUD, validation and protection](tests/crud.test.ts) | Run `npx vitest run tests/crud.test.ts`: create, update and delete each resource with a screen; submit duplicate values; update passwords and roles; attempt deletes of referenced rows; try Admin self-deactivation. | Changes persist; validation and duplicate errors are clear; referenced rows and roles remain; passwords are stored only as bcrypt hashes; Admin cannot deactivate their own account. | **Pass.** 14/14 tests passed. All CRUD paths persisted; duplicate and protected-delete cases returned messages and left rows intact; stored hashes did not equal the submitted passwords. |
| [Role-specific Own behavior](tests/roles.test.ts) | Run `npx vitest run tests/roles.test.ts`: Agent CRU on tenants and Own Lease/Payment actions; Owner Own Property Create/Update; Tenant custom Update-Own; a deactivated account using its existing session. | Agent is limited to their own leases/payments and cannot delete them; forged agent/tenant/owner IDs are ignored or refused; Owner and Tenant cannot cross their scope; a deactivated session is denied on its next action. | **Pass.** 6/6 tests passed. Forged IDs were forced or rejected, other agents’/owners’ rows stayed unchanged, and the deactivated account could not act. |
| [Active-lease overlap rule](tests/lease-overlap.test.ts) | Run `npx vitest run tests/lease-overlap.test.ts`: insert Active and Pending leases directly to test overlapping and adjacent dates; activate an overlapping Pending lease; edit an Active lease into an overlap; terminate early and retry activation. | PostgreSQL rejects overlapping Active ranges, including a shared boundary day, while adjacent dates are allowed. Pending-to-Active and Active date edits fail with the friendly message and no row changes. Early termination releases the range. | **Pass.** 7/7 tests passed. The exclusion constraint rejected the invalid inserts/updates, adjacent dates succeeded, both actions returned the overlap message with the lease unchanged, and the post-termination lease activated successfully. |
| [Page permissions and scoped lists](tests/page-permissions.test.ts) | Run `npx vitest run tests/page-permissions.test.ts`: open all 29 resource pages with no permissions; open list pages as every role; open new/edit/terminate/role-permission pages as Admin; request the protected layout without a session. | No-permission requests see Access denied and no other resource’s rows; each role can open only its permitted list pages; Admin can open all forms; unauthenticated layout requests redirect to `/login`. | **Pass.** 14/14 tests passed. The role/page matrix matched, scoped lists contained only the actor’s rows, and the protected layout redirected to `/login`. |
| [URL ID tampering](tests/url-own-scope.test.ts) | Run `npx vitest run tests/url-own-scope.test.ts`: sign in as Agent, Tenant and Owner with the needed Update-Own grants, open an own lease/payment/property edit page, then replace the numeric ID with another actor’s valid ID. | The own record opens; the other actor’s record returns not found and exposes no data. | **Pass.** 3/3 tests passed. Own pages opened; every replaced ID took the `notFound` path, including another tenant’s lease and payment. |
| Full regression suite | Run `npm test`. | Every suite passes against the disposable test database. | **Pass.** 7 test files, 122 tests passed, 0 failed. |

## Troubleshooting

- **`npm run db:start` cannot reach Docker.** Start Docker Desktop (or the Docker daemon), then check that `docker compose version` works. The Compose plugin is required.
- **Port 5433 is already in use.** Change the published port in [compose.yaml](compose.yaml), and change the port in both URLs in `.env` to match. The database is bound to `127.0.0.1` so it is not exposed to other machines.
- **The database user cannot install `btree_gist`.** Use a role with permission to create extensions, or use the included Docker database.
- **Login or the app fails after setup.** Check that `AUTH_SECRET` is no longer the placeholder, that `.env` is in the project root, and that `npm run db:start` reports a healthy database.
- **The tests refuse to run.** `TEST_DATABASE_URL` must point to a different database whose name ends in `_test`. With Docker, make sure its first start completed.
- **The test database is missing after changing Docker files.** Init scripts only run for a new volume. Recreate it with `docker compose down -v`, then `npm run db:start` and `npm run db:setup`. This deletes the local Docker database data.
- **Wrong Node.js version.** Use Node.js 24 LTS (`.nvmrc`); with nvm, run `nvm use` in the project root before `npm install`.
- **Prisma reports a missing or stale client.** Run `npm install` or `npx prisma generate`, then restart the development server.

## Useful commands

- `npx prisma validate` — validate the Prisma schema.
- `npx prisma generate` — regenerate the Prisma client after a schema change.
- `npx prisma migrate status` — check whether migrations are applied.
- `npx prisma db seed` — populate or refresh the demo data.
- `npm run db:start` — start the Docker PostgreSQL database and wait for it to be healthy.
- `npm run db:stop` — stop the Docker database without deleting its volume.
- `npm run db:setup` — apply migrations and run the seed against `DATABASE_URL`.
- `npm run lint` — run ESLint.
- `npm test` — run the authorization, CRUD and database-rule tests against `TEST_DATABASE_URL`.
- `npm run test:watch` — run the same tests in watch mode.
- `npm run build` — create a production build.

## References

- [Next.js documentation](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Next.js Server Actions](https://nextjs.org/docs/app/guides/server-actions)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Docker Compose](https://docs.docker.com/compose/)
- [PostgreSQL Docker image](https://hub.docker.com/_/postgres)
- [nvm](https://github.com/nvm-sh/nvm)
- [Prisma ORM 7 Next.js guide](https://www.prisma.io/docs/guides/v7/frameworks/nextjs)
- [Prisma ORM 7 driver adapters](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers)
- [Prisma ORM 7: Unsupported database features](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/unsupported-database-features)
- [Prisma ORM 7: Seeding](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- [Auth.js Credentials provider](https://authjs.dev/getting-started/authentication/credentials)
- [Auth.js custom sign-in page](https://authjs.dev/guides/pages/signin)
- [Auth.js extending the session](https://authjs.dev/guides/extending-the-session)
- [Auth.js environment variables and deployment](https://authjs.dev/getting-started/deployment)
- [Zod documentation](https://zod.dev)
- [Vitest documentation](https://vitest.dev/guide/)
- [Next.js serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [PostgreSQL btree_gist](https://www.postgresql.org/docs/16/btree-gist.html)
- [PostgreSQL exclusion constraints](https://www.postgresql.org/docs/16/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION)
