# Build plan for Problems 4 and 5

Give DeepSeek one step at a time. Test it, then commit with Git before the next step.

## Step 1: Project setup
Prompt: "Read AGENTS.md and PLAN.md. Do Step 1 only: create a Next.js TypeScript app here without overwriting these files, add Prisma, connect to PostgreSQL through DATABASE_URL, and add .env.example."
Check: `npm run dev` opens a page.

## Step 2: Database
Prompt: "Do Step 2: write the Prisma schema and migration for every table, including the check constraints and the lease overlap exclusion constraint."
Check: all 11 tables exist. Inserting two overlapping Active leases in SQL fails.

## Step 3: Seed data
Prompt: "Do Step 3: seed roles, permissions, one user per role plus a second owner and tenant, several records per core table, and leases in all four statuses, including back-to-back leases on one property."
Check: run the seed and view the data with `npx prisma studio`.

## Step 4: Login and permission helper (Problem 5)
Prompt: "Do Step 4: add login, logout, and one server-side permission helper that returns whether an action is allowed and the Own-scope filter. Block inactive users."
Check: each seeded user can log in; a wrong password and an inactive user cannot.

## Step 5: Simple CRUD
Prompt: "Do Step 5: build list, create, edit and delete screens for PropertyType, Owner, Tenant and Agent, using the permission helper and Zod validation."
Check: duplicates are rejected; deleting a referenced record shows a message.

## Step 6: Properties
Prompt: "Do Step 6: build Property CRUD with owner and type selection."
Check: an owner sees only their own properties.

## Step 7: Leases and payments
Prompt: "Do Step 7: build Lease and Payment CRUD, including activate and terminate."
Check: overlapping activation is refused with a clear message.

## Step 8: Users, roles and permissions (Problem 5)
Prompt: "Do Step 8: build Admin screens to manage user accounts, assign roles, and configure role permissions."
Check: removing a permission takes effect on the user's next request.

## Step 9: Security review and tests
Prompt: "Do Step 9: check every server action and route for permission and Own-scope checks, then write automated tests for CRUD, the overlap rule and each role."
Check: as Tenant, changing an ID in the URL does not show another tenant's data.

## Step 10: Submission
Prompt: "Do Step 10: write README.md with setup and run steps, demo accounts, cited resources, and a test report table (test, steps, expected, actual)."
Then take your own screenshots of Create, Read, Update, Delete, the overlap error and an access-denied case. Export a database script (`pg_dump`) and leave out node_modules and .env when zipping.
