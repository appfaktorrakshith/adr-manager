-- V9000: dev-only seed location baseline marker.
-- This file establishes the seed migration location so FLYWAY_LOCATIONS can
-- include filesystem:/flyway/sql/seed in development without errors.
-- Dev sign-in seed rows are added by the User Access and Navigation requirement
-- task once the users table exists in user_access_and_navigation schema.
-- Seed convention: synthetic data only; no plaintext passwords; no production data.
SELECT 1;
