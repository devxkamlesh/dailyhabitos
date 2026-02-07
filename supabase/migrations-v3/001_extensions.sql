-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 001_extensions.sql
-- Description: Required PostgreSQL extensions
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cryptographic functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================
-- Common utility function used across migrations
-- =============================================

-- Auto-update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_updated_at_column() IS 'Trigger function to auto-update updated_at timestamp';
