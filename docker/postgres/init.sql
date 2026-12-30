-- This script runs once, when the Docker volume is first initialized.
-- The development database is created by POSTGRES_DB in compose.yaml.
-- Tests need a separate, disposable database.
CREATE DATABASE "property_leasing_management_db_test" OWNER "leasing";
