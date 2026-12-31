# Property Leasing Management

A Next.js (App Router, TypeScript) application for managing property types, owners, properties, tenants, agents, leases and rent payments. Built with Prisma 7, PostgreSQL 16 and Auth.js.

## Requirements

- Node.js 24 (pinned in [.nvmrc](.nvmrc)); run `nvm use` if you use nvm
- Either Docker Desktop/Engine with Compose, or PostgreSQL 16 with permission to create extensions (`btree_gist`)

## Setup

1. Create `.env` and generate the secret:

   ```bash
   cp .env.example .env
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

   Paste the output into `AUTH_SECRET` in `.env`. Never commit `.env`.

2. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

3. Set up the database with **one** of the options below.

### Option A — Docker (recommended)

Leave `.env` as copied and run:

```bash
npm run db:start
npm run db:setup
```

`db:start` starts PostgreSQL 16 on `127.0.0.1:5433` and creates the application and test databases on first run. `db:setup` applies migrations and seeds demo data.

Stop the database with `npm run db:stop`. To reset it (deletes local data), run `docker compose down -v` and repeat the two commands.

### Option B — Your own PostgreSQL

Create the application and test databases:

```bash
createdb -h localhost -U postgres property_leasing_management_db
createdb -h localhost -U postgres property_leasing_management_db_test
```

`-h localhost` connects over TCP and prompts for the `postgres` password. If password authentication is not configured, run the commands as the OS user instead, for example `sudo -u postgres createdb property_leasing_management_db`.

Set your connection strings in `.env` (replace `mypassword` with your password):

```dotenv
DATABASE_URL="postgresql://postgres:mypassword@localhost:5432/property_leasing_management_db"
TEST_DATABASE_URL="postgresql://postgres:mypassword@localhost:5432/property_leasing_management_db_test"
```

Then apply migrations and seed demo data:

```bash
npm run db:setup
```

The test database name must end in `_test`. The database user must be allowed to install the `btree_gist` extension (the `postgres` user normally can).

## Run

Start the app with `npm run dev`, then open [http://localhost:3000](http://localhost:3000) and sign in at `/login`.

## Demo accounts

All accounts use the password `Password123!`: `admin` (Admin), `agent1`/`agent2` (Agent; `agent2` is inactive), `owner1`/`owner2` (Owner), `tenant1`/`tenant2` (Tenant).

## Environment variables

Set these in `.env` (see [.env.example](.env.example)): `DATABASE_URL` (application database), `AUTH_SECRET` (must not be the placeholder), `AUTH_TRUST_HOST=true`, and `TEST_DATABASE_URL` (separate disposable test database; its name must end in `_test`).

## Tests

Run `npm test`. The suite uses the separate test database (Docker creates it automatically; for your own PostgreSQL, create it as above), truncates all application tables, and refuses to run unless the database name ends in `_test`.

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm run start` | Build and run locally for production |
| `npm test` / `npm run test:watch` | Run tests once / in watch mode |
| `npm run db:start` / `npm run db:stop` | Start / stop the Docker database |
| `npm run db:setup` | Apply migrations and seed demo data |
| `npm run lint` | Run ESLint |

Use `npx prisma migrate dev` and commit the migration when changing the Prisma schema. Do not use `prisma db push`: the CHECK and exclusion constraints live in the migration SQL. After schema changes, run `npx prisma generate` and restart `npm run dev`.

## Troubleshooting

- **`npm run db:start` fails:** make sure Docker is running and the Compose plugin is available (`docker compose version`).
- **Port 5433 is already in use:** change the published port in [compose.yaml](compose.yaml) and update both URLs in `.env`.
- **Login or startup fails:** check that `.env` is in the project root and `AUTH_SECRET` is not the placeholder.
- **Prisma reports a missing or stale client:** run `npx prisma generate` and restart the development server.
