-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 000_reset.sql
-- Purpose: CLEAN RESET. Drops the entire public schema.
-- Version: 4.0.0
--
-- ⚠️  DESTRUCTIVE: removes ALL data and objects in `public`.
-- Only run this on a database you intend to reset permanently.
-- Run order: 000 -> 021.
-- =============================================

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO anon;
GRANT ALL ON SCHEMA public TO authenticated;
GRANT ALL ON SCHEMA public TO service_role;

COMMENT ON SCHEMA public IS 'Daily Habit OS V4 schema';
