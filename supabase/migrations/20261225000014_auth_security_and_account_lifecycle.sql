-- =============================================================================
-- Migration 000014: Auth Security Audit Logs, Profile Preferences & Account Deletion Requests
-- Forward-only, idempotent, RLS-enabled. Never stores passwords, OTPs, or tokens.
-- Apply via Supabase SQL Editor or `supabase db push` when connected.
-- =============================================================================

-- 1. Extend public.profiles with non-sensitive account metadata
--    NOTE: Authoritative RBAC stays in public.user_roles (never duplicated in profiles).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'bn')),
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;

-- Protect server-controlled verification columns from client tampering
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT (select public.is_admin()) THEN
    NEW.id := OLD.id;
    NEW.created_at := OLD.created_at;
    -- Keep profiles.email aligned with auth.users; email changes go through Supabase Auth
    NEW.email := OLD.email;
    -- Phone verification timestamps may only be written by trusted server/admin workflows
    NEW.phone_verified_at := OLD.phone_verified_at;
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Authentication Activity Logs (immutable audit trail; admin/staff SELECT only)
CREATE TABLE IF NOT EXISTS public.auth_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (
    event_type IN (
      'register',
      'email_otp_requested',
      'email_verified',
      'login_success',
      'login_failed',
      'logout',
      'logout_global',
      'password_recovery_requested',
      'password_changed',
      'email_change_requested',
      'phone_verified',
      'account_deletion_requested',
      'account_deletion_cancelled'
    )
  ),
  auth_method text NOT NULL DEFAULT 'password' CHECK (
    auth_method IN ('password', 'email_otp', 'phone_otp', 'recovery_link', 'session', 'system')
  ),
  status text NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'failed', 'pending')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_activity_logs_user_created
  ON public.auth_activity_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_activity_logs_event_created
  ON public.auth_activity_logs (event_type, created_at DESC);

ALTER TABLE public.auth_activity_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.auth_activity_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.auth_activity_logs TO authenticated;

DROP POLICY IF EXISTS auth_activity_logs_select_admin ON public.auth_activity_logs;
CREATE POLICY auth_activity_logs_select_admin
  ON public.auth_activity_logs
  FOR SELECT
  TO authenticated
  USING ((select public.is_admin_or_staff()));

-- Safe helper RPC allowing an authenticated user to append ONLY their own non-secret event.
-- Drops any suspicious keys (password, otp, token, secret, authorization) before insert.
CREATE OR REPLACE FUNCTION public.log_auth_event(
  p_event_type text,
  p_auth_method text DEFAULT 'password',
  p_status text DEFAULT 'success',
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_meta jsonb := '{}'::jsonb;
  v_k text;
  v_v jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  IF p_event_type NOT IN (
    'register',
    'email_otp_requested',
    'email_verified',
    'login_success',
    'logout',
    'logout_global',
    'password_changed',
    'email_change_requested',
    'account_deletion_requested',
    'account_deletion_cancelled'
  ) THEN
    RAISE EXCEPTION 'INVALID_AUTH_EVENT_TYPE' USING ERRCODE = '22023';
  END IF;

  IF p_metadata IS NOT NULL AND jsonb_typeof(p_metadata) = 'object' THEN
    FOR v_k, v_v IN SELECT * FROM jsonb_each(p_metadata)
    LOOP
      IF lower(v_k) NOT IN ('password', 'otp', 'code', 'token', 'access_token', 'refresh_token', 'secret', 'authorization') THEN
        v_clean_meta := v_clean_meta || jsonb_build_object(v_k, v_v);
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.auth_activity_logs (user_id, event_type, auth_method, status, metadata)
  VALUES (v_uid, p_event_type, COALESCE(NULLIF(btrim(p_auth_method), ''), 'password'), COALESCE(NULLIF(btrim(p_status), ''), 'success'), v_clean_meta);
END;
$$;

REVOKE ALL ON FUNCTION public.log_auth_event(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_auth_event(text, text, text, jsonb) TO authenticated;

-- 3. Account Deletion Requests (preserves orders & financial audit history)
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'under_review', 'approved', 'rejected', 'cancelled', 'completed')
  ),
  requested_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_account_deletion_one_pending_per_user
  ON public.account_deletion_requests (user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_account_deletion_status_requested
  ON public.account_deletion_requests (status, requested_at DESC);

DROP TRIGGER IF EXISTS trg_account_deletion_requests_updated_at ON public.account_deletion_requests;
CREATE TRIGGER trg_account_deletion_requests_updated_at
  BEFORE UPDATE ON public.account_deletion_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.account_deletion_requests FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.account_deletion_requests TO authenticated;

DROP POLICY IF EXISTS deletion_requests_select_own_or_staff ON public.account_deletion_requests;
CREATE POLICY deletion_requests_select_own_or_staff
  ON public.account_deletion_requests
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.is_admin_or_staff()));

DROP POLICY IF EXISTS deletion_requests_insert_own ON public.account_deletion_requests;
CREATE POLICY deletion_requests_insert_own
  ON public.account_deletion_requests
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND status = 'pending');

DROP POLICY IF EXISTS deletion_requests_update_own_cancel ON public.account_deletion_requests;
CREATE POLICY deletion_requests_update_own_cancel
  ON public.account_deletion_requests
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id AND status = 'pending')
  WITH CHECK ((select auth.uid()) = user_id AND status = 'cancelled');

DROP POLICY IF EXISTS deletion_requests_update_admin ON public.account_deletion_requests;
CREATE POLICY deletion_requests_update_admin
  ON public.account_deletion_requests
  FOR UPDATE
  TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));
