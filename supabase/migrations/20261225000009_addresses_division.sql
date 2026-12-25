-- =============================================================================
-- Migration 000009: Add nullable `division` column to `public.addresses`
-- Purpose: Support Bangladesh Division -> District -> City -> Area address entry
--          in Phase 05 without breaking any existing rows or constraints.
-- =============================================================================

ALTER TABLE public.addresses
  ADD COLUMN IF NOT EXISTS division text;
