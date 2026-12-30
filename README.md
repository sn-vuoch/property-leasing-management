# Property Leasing Management

Database Systems course, Project 07. A Next.js (App Router, TypeScript) application for managing property types, owners, properties, tenants, agents, leases and rent payments.

This repository currently contains **Step 1** of `PLAN.md`: the Next.js app, the Prisma client, and the PostgreSQL connection. The data model, login, permissions, and CRUD screens are added in later steps.

## Stack

- Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS)
- PostgreSQL 16
- Prisma ORM 7.10.1 with the `@prisma/adapter-pg` driver adapter

## Setup

Prerequisites: Node.js 22.12+ (or 24+), npm, and a running PostgreSQL server.

1. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your local PostgreSQL database.

3. Start the development server and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

The home page runs `SELECT 1` through Prisma and reports whether the database is reachable.

## Useful commands

- `npx prisma validate` — validate the Prisma schema.
- `npx prisma generate` — regenerate the Prisma client after a schema change.
- `npm run lint` — run ESLint.
- `npm run build` — create a production build.

## References

- [Next.js documentation](https://nextjs.org/docs)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Prisma ORM 7 Next.js guide](https://www.prisma.io/docs/guides/v7/frameworks/nextjs)
- [Next.js serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
