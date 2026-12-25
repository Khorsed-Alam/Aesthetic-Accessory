-- =============================================================================
-- Migration 000013: Grant SELECT on new non-secret payments columns to authenticated
--                   and revoke anon privileges on webhook events and refunds.
-- =============================================================================

-- PostgreSQL does not auto-grant column privileges on columns added via ALTER TABLE
-- when a table already uses column-level SELECT grants (used to protect gateway_response).
GRANT SELECT (
  attempt_number,
  idempotency_key,
  gateway_session_id,
  gateway_redirect_url,
  environment,
  failure_reason,
  reconciled_at,
  reconciled_by
) ON public.payments TO authenticated;

-- Re-assert strict column privilege revocation on sensitive gateway_response
REVOKE SELECT (gateway_response), INSERT (gateway_response), UPDATE (gateway_response)
  ON public.payments FROM PUBLIC, anon, authenticated;

-- Defense-in-depth: match payment_reconciliations (anon denied at table privilege layer)
REVOKE ALL ON TABLE public.payment_webhook_events FROM anon;
REVOKE ALL ON TABLE public.refunds FROM anon;
