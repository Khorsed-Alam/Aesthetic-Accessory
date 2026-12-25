# Phase 08 Security Audit — Checkout & Orders

## Security Controls Implemented & Verified
1. **Server-Derived Identity:** All RPCs (`validate_checkout_coupon`, `place_order`, `cancel_own_order`, `admin_update_order_status`) derive the caller from `auth.uid()`. None accept a client `user_id`.
2. **Zero Client Price / Total / Shipping Trust:** `place_order` recomputes unit prices, line totals, coupon discounts, zone-based delivery fees, express surcharges, and grand total strictly inside PostgreSQL. DB CHECK constraints (`chk_orders_total_math`, `chk_orders_discount_lte_subtotal`, `chk_order_items_line_total`) enforce mathematical consistency.
3. **Privilege Separation & `EXECUTE` Grants:**
   - `anon` revoked from all 4 checkout/order RPCs and `public.order_internal_notes`.
   - `public._compute_coupon_discount()` revoked from `PUBLIC`, `anon`, and `authenticated`.
   - `admin_update_order_status` verifies `(SELECT public.is_admin_or_staff())` before reading or mutating any order.
   - All `SECURITY DEFINER` functions set `SET search_path TO ''`.
4. **Internal Notes Isolation:** Rather than placing staff notes as a column on `orders` (which customers can `SELECT`), Phase 08 stores them in `public.order_internal_notes` with RLS policies restricted solely to `is_admin_or_staff()`.
5. **No Direct Order Writes:** Customers have no `INSERT`, `UPDATE`, or `DELETE` RLS policies on `orders`, `order_items`, `order_addresses`, `order_status_history`, or `coupon_redemptions`.
6. **Concurrency & Anti-Abuse:**
   - Per-key transaction advisory lock (`pg_advisory_xact_lock`) + unique partial index `uq_orders_user_idempotency` blocks duplicate order submissions.
   - Deterministic `ORDER BY product_id, variant_id NULLS FIRST` + `FOR UPDATE` locks on `inventory` prevent deadlocks and overselling under concurrent requests.
   - `SELECT ... FROM public.coupons ... FOR UPDATE` serializes concurrent redemptions to prevent `usage_limit` and `per_user_limit` race abuse.
7. **Phase 09 Payment Boundary:** Non-`cod` payment methods are rejected inside `place_order` with `PAYMENT_METHOD_PHASE09_PENDING` so unverified gateway orders cannot be forged.
8. **No Secrets Exposed:** Zero `service_role` keys in frontend code or QA scripts.

## Supabase Security Advisor Status (`get_advisors`)
- **ERROR findings:** `0`.
- **Expected WARN findings:**
  - [lint=0029_authenticated_security_definer_function_executable](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) — lists our 4 intentional `authenticated`-only checkout/order RPCs (`validate_checkout_coupon`, `place_order`, `cancel_own_order`, `admin_update_order_status`) plus prior Phase 04–06 helpers. Each validates `auth.uid()` or `is_admin_or_staff()` explicitly and pins `search_path = ''`.
  - [lint=0028_anon_security_definer_function_executable](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) — pre-existing role helper functions and trigger function `validate_cart_item_stock()` (PostgreSQL prohibits direct RPC calls to `RETURNS trigger` functions).
