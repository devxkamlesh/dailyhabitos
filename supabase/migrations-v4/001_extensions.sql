-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 001_extensions.sql
-- Domain: Extensions + shared helpers
-- Version: 4.0.0
-- =============================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- gen_random_uuid(), digest()
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- SHARED TRIGGER FUNCTION: keep updated_at fresh
-- Used by every table with an updated_at column.
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_updated_at_column IS 'Sets updated_at = NOW() on row update';
