-- =====================================================================
--  Fursa — Migration: login token invalidation
--  Run ONCE on an existing database (schema.sql already has this column).
--  Run it BEFORE deploying the backend code that uses it, or every signed-in request fails.
--  Safe to run again.
-- =====================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
