-- =============================================================================
-- Migration 000008: Revoke PUBLIC and anon EXECUTE on admin-only RPCs
-- Note: Both functions already enforce `is_admin_or_staff()` inside their body.
--       Revoking PUBLIC and anon removes anonymous RPC surface (advisor 0028).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION public.get_admin_product_costs(uuid[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_payment_gateway_response(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_admin_product_costs(uuid[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_payment_gateway_response(uuid) TO authenticated, service_role;
