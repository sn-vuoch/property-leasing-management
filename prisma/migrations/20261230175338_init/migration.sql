-- Initial schema for Property Leasing Management.
-- Prisma-generated tables and indexes, followed by constraints that
-- Prisma cannot express in schema.prisma.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- CreateTable
CREATE TABLE "PropertyType" (
    "type_id" SERIAL NOT NULL,
    "type_name" VARCHAR(50) NOT NULL,
    "description" VARCHAR(255),

    CONSTRAINT "PropertyType_pkey" PRIMARY KEY ("type_id")
);

-- CreateTable
CREATE TABLE "Owner" (
    "owner_id" SERIAL NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(100),
    "address" VARCHAR(255),

    CONSTRAINT "Owner_pkey" PRIMARY KEY ("owner_id")
);

-- CreateTable
CREATE TABLE "Property" (
    "property_id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "property_code" VARCHAR(20) NOT NULL,
    "address" VARCHAR(255) NOT NULL,
    "city" VARCHAR(50) NOT NULL,
    "bedrooms" INTEGER,
    "area_sqm" DECIMAL(8,2),
    "listed_rent" DECIMAL(10,2),
    "property_status" VARCHAR(20),

    CONSTRAINT "Property_pkey" PRIMARY KEY ("property_id")
);

-- CreateTable
CREATE TABLE "Tenant" (
    "tenant_id" SERIAL NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "national_id" VARCHAR(30) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(100),

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("tenant_id")
);

-- CreateTable
CREATE TABLE "Agent" (
    "agent_id" SERIAL NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "hire_date" DATE NOT NULL,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("agent_id")
);

-- CreateTable
CREATE TABLE "Lease" (
    "lease_id" SERIAL NOT NULL,
    "property_id" INTEGER NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "agent_id" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "rent_amount" DECIMAL(10,2),
    "deposit_amount" DECIMAL(10,2),
    "lease_status" VARCHAR(20),

    CONSTRAINT "Lease_pkey" PRIMARY KEY ("lease_id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "payment_id" SERIAL NOT NULL,
    "lease_id" INTEGER NOT NULL,
    "payment_date" DATE NOT NULL,
    "amount" DECIMAL(10,2),
    "rent_month" DATE,
    "payment_method" VARCHAR(20),

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "Role" (
    "role_id" SERIAL NOT NULL,
    "role_name" VARCHAR(30) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("role_id")
);

-- CreateTable
CREATE TABLE "UserAccount" (
    "user_id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "owner_id" INTEGER,
    "tenant_id" INTEGER,
    "agent_id" INTEGER,
    "username" VARCHAR(50) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "is_active" BOOLEAN DEFAULT true,

    CONSTRAINT "UserAccount_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "permission_id" SERIAL NOT NULL,
    "resource" VARCHAR(30),
    "action" VARCHAR(10),
    "scope" VARCHAR(10),

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("permission_id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyType_type_name_key" ON "PropertyType"("type_name");

-- CreateIndex
CREATE UNIQUE INDEX "Owner_email_key" ON "Owner"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Property_property_code_key" ON "Property"("property_code");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_national_id_key" ON "Tenant"("national_id");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_email_key" ON "Tenant"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Agent_email_key" ON "Agent"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Role_role_name_key" ON "Role"("role_name");

-- CreateIndex
CREATE UNIQUE INDEX "UserAccount_owner_id_key" ON "UserAccount"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "UserAccount_tenant_id_key" ON "UserAccount"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "UserAccount_agent_id_key" ON "UserAccount"("agent_id");

-- CreateIndex
CREATE UNIQUE INDEX "UserAccount_username_key" ON "UserAccount"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_resource_action_scope_key" ON "Permission"("resource", "action", "scope");

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "Owner"("owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "PropertyType"("type_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lease" ADD CONSTRAINT "Lease_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "Property"("property_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lease" ADD CONSTRAINT "Lease_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "Tenant"("tenant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lease" ADD CONSTRAINT "Lease_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "Agent"("agent_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "Lease"("lease_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAccount" ADD CONSTRAINT "UserAccount_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "Role"("role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAccount" ADD CONSTRAINT "UserAccount_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "Owner"("owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAccount" ADD CONSTRAINT "UserAccount_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "Tenant"("tenant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAccount" ADD CONSTRAINT "UserAccount_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "Agent"("agent_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "Role"("role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "Permission"("permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom CHECK constraints
ALTER TABLE "Property"
  ADD CONSTRAINT "property_bedrooms_nonnegative" CHECK ("bedrooms" >= 0),
  ADD CONSTRAINT "property_area_sqm_positive" CHECK ("area_sqm" > 0),
  ADD CONSTRAINT "property_listed_rent_positive" CHECK ("listed_rent" > 0),
  ADD CONSTRAINT "property_status_valid" CHECK ("property_status" IN ('Available', 'Maintenance', 'Inactive'));

ALTER TABLE "Lease"
  ADD CONSTRAINT "lease_dates_valid" CHECK ("end_date" > "start_date"),
  ADD CONSTRAINT "lease_rent_amount_positive" CHECK ("rent_amount" > 0),
  ADD CONSTRAINT "lease_deposit_amount_nonnegative" CHECK ("deposit_amount" >= 0),
  ADD CONSTRAINT "lease_status_valid" CHECK ("lease_status" IN ('Pending', 'Active', 'Expired', 'Terminated'));

ALTER TABLE "Payment"
  ADD CONSTRAINT "payment_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "payment_rent_month_first_day" CHECK (EXTRACT(DAY FROM "rent_month") = 1),
  ADD CONSTRAINT "payment_method_valid" CHECK ("payment_method" IN ('Cash', 'Bank Transfer', 'QR'));

ALTER TABLE "Permission"
  ADD CONSTRAINT "permission_action_valid" CHECK ("action" IN ('Create', 'Read', 'Update', 'Delete')),
  ADD CONSTRAINT "permission_scope_valid" CHECK ("scope" IN ('All', 'Own'));

ALTER TABLE "UserAccount"
  ADD CONSTRAINT "user_account_single_link" CHECK (num_nonnulls("owner_id", "tenant_id", "agent_id") <= 1);

-- No two Active leases may overlap for the same property (dates inclusive).
-- Applies on INSERT and UPDATE, including Pending -> Active.
ALTER TABLE "Lease"
  ADD CONSTRAINT "lease_active_no_overlap"
  EXCLUDE USING gist (
    "property_id" WITH =,
    daterange("start_date", "end_date", '[]') WITH &&
  )
  WHERE ("lease_status" = 'Active');
