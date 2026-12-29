-- V1 baseline: create one schema per bounded context.
-- IF NOT EXISTS ensures idempotency on re-runs.
-- No feature tables — those are owned by individual requirement migration tasks.

CREATE SCHEMA IF NOT EXISTS invoice_management;
CREATE SCHEMA IF NOT EXISTS payment_recording;
CREATE SCHEMA IF NOT EXISTS account_balances;
CREATE SCHEMA IF NOT EXISTS billing_change_investigation;
CREATE SCHEMA IF NOT EXISTS user_access_and_navigation;
