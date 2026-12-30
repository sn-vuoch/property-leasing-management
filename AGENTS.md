# Property Leasing Management (Database System Course, Project 07)

Student assignment. The requirements and database design below are already decided. Follow them, use the same names everywhere, and ask before changing the design.

## Scenario
A leasing agency manages properties, property types, owners, tenants, agents, leases and rent payments. An owner may own many properties. A tenant may sign leases for different properties over time. **A property must not have overlapping active leases.**

## Stack
- Next.js (App Router, TypeScript), PostgreSQL
- Prisma for schema, migrations and seed (raw SQL in a migration where Prisma cannot express a constraint)
- Auth.js with username and password (Credentials), passwords hashed with bcrypt
- Zod for server-side validation

## Schema
Keep these table and column names. All `*_id` primary keys are auto-increment integers. NN = not null, UQ = unique.

- PropertyType: type_id PK, type_name varchar(50) NN UQ, description varchar(255)
- Owner: owner_id PK, full_name varchar(100) NN, phone varchar(20) NN, email varchar(100) UQ, address varchar(255)
- Property: property_id PK, owner_id FK NN, type_id FK NN, property_code varchar(20) NN UQ, address varchar(255) NN, city varchar(50) NN, bedrooms int (>= 0), area_sqm decimal(8,2) (> 0), listed_rent decimal(10,2) (> 0), property_status varchar(20) (Available, Maintenance, Inactive)
- Tenant: tenant_id PK, full_name varchar(100) NN, national_id varchar(30) NN UQ, phone varchar(20) NN, email varchar(100) UQ
- Agent: agent_id PK, full_name varchar(100) NN, phone varchar(20) NN, email varchar(100) NN UQ, hire_date date NN
- Lease: lease_id PK, property_id FK NN, tenant_id FK NN, agent_id FK NN, start_date date NN, end_date date NN (> start_date), rent_amount decimal(10,2) (> 0), deposit_amount decimal(10,2) (>= 0), lease_status varchar(20) (Pending, Active, Expired, Terminated)
- Payment: payment_id PK, lease_id FK NN, payment_date date NN, amount decimal(10,2) (> 0), rent_month date (first day of month), payment_method varchar(20) (Cash, Bank Transfer, QR)
- Role: role_id PK, role_name varchar(30) NN UQ
- UserAccount: user_id PK, role_id FK NN, owner_id FK UQ null, tenant_id FK UQ null, agent_id FK UQ null, username varchar(50) NN UQ, password_hash varchar(255) NN, is_active boolean default true
- Permission: permission_id PK, resource varchar(30), action varchar(10) (Create, Read, Update, Delete), scope varchar(10) (All, Own), UQ(resource, action, scope)
- RolePermission: role_id FK, permission_id FK, PK(role_id, permission_id)

## Business rules
1. No two Active leases for one property may have overlapping dates (both dates inclusive). Enforce in PostgreSQL with `btree_gist` and an exclusion constraint on `property_id WITH =, daterange(start_date, end_date, '[]') WITH &&` `WHERE (lease_status = 'Active')`, and show a friendly message in the app. This also applies when Pending becomes Active.
2. Early termination sets lease_status to Terminated and end_date to the termination date.
3. Several payments per lease and month are allowed (partial payments).
4. Occupancy is derived from leases, not stored in property_status.
5. A record referenced by other records cannot be deleted; show a clear message. Leases with payments are terminated instead. User accounts can be deactivated.
6. A UserAccount links to at most one of owner_id, tenant_id, agent_id (check constraint).

## Authorization
Permissions come from the database (Role, RolePermission, Permission) and are editable by Admin. Check them **on the server** for every read and write (server actions and route handlers). Hiding buttons is not enough. For scope Own, filter the query by the user's linked record.

Default permissions (C, R, U, D):

| Role | Permissions |
|---|---|
| Admin | CRUD All on every resource, including users, roles and permissions |
| Agent | R All on PropertyType, Owner, Property; CRU All on Tenant; CRU Own on Lease and Payment |
| Owner | R Own on Owner, Property, Lease, Payment; R All on PropertyType |
| Tenant | R Own on Tenant, Lease, Payment |

Meaning of Own:
- Agent: leases where agent_id is theirs, and payments of those leases. On create, agent_id is forced to theirs.
- Owner: their Owner row, their properties, and leases and payments of those properties.
- Tenant: their Tenant row, their leases and payments of those leases.

## Working rules
- Do one step of PLAN.md at a time, then stop, list what changed and how to test it.
- Explain the code simply: the student must be able to present and defend it.
- Never store plain-text passwords or commit `.env`.
- Note any external code or resource used in README.md.
