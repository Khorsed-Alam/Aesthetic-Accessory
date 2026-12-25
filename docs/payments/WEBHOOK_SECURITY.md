# Webhook & Payment Security Audit — Aesthetic Accessory (Phase 09)

## 1. Threat Model & Mitigations

| Threat | Mitigation Implemented |
| --- | --- |
| **Forged `/payment/success` URL parameters** | `PaymentStatusPage.tsx` refuses to trust the route path or query string. It queries `get_customer_payment_status()` and displays a warning banner (`"Payment Not Verified Yet"`) whenever DB status ≠ `paid`. |
| **Forged IPN / webhook payload** | `payment-webhook` never trusts `status=VALID` in the incoming body. It always performs a server-to-server verification call to the gateway's validation API before calling `finalize_verified_payment()`. Optional `x-webhook-secret` header is checked with timing-safe comparison when `PAYMENT_WEBHOOK_SECRET` is set. |
| **Replay / duplicate webhook delivery** | `payment_webhook_events` enforces a `UNIQUE (gateway, event_id)` constraint. Replays return `{ received: true, duplicate: true }` with HTTP `200` without mutating payment/order state. |
| **Double-payment / double-order confirmation** | `uq_payments_one_paid_per_order` prevents more than one `paid` row per order. `finalize_verified_payment()` short-circuits repeated verified callbacks with `deduplicated: true` and never double-commits inventory. |
| **Amount or currency tampering** | `finalize_verified_payment()` compares `verified_amount` and `verified_currency` against the DB payment row. Mismatches are rejected with `AMOUNT_OR_CURRENCY_MISMATCH`, logged in `payment_reconciliations`, and the cart stays intact. |
| **Invalid status transitions** | `trg_payments_validate_transition` enforces legal transitions (e.g., blocks `paid → failed` and `failed → paid`). |
| **Sensitive gateway data leakage** | Direct `SELECT`/`INSERT`/`UPDATE` on `payments.gateway_response` is revoked from `PUBLIC`, `anon`, and `authenticated`. Admins inspect payloads exclusively via `get_admin_payment_gateway_response()`, which redacts secrets (`store_passwd`, `app_secret`, `signature_key`, tokens, keys) and masks card numbers to the last 4 digits. |
| **Client-side refund / privilege escalation** | `record_payment_attempt()` and `finalize_verified_payment()` are executable by `service_role` only. `admin_record_refund()` verifies `is_admin_or_staff()`, prevents over-refunds, and blocks non-staff callers (`42501`). |
| **Cross-customer payment snooping** | RLS policies + `get_customer_payment_status()` scope reads strictly to `auth.uid() = user_id` or `is_admin_or_staff()`. |
| **Premature cart clearing** | `place_order()` clears `cart_items` only for `cod`. For online gateways, cart items remain intact until verified payment succeeds. |
| **Hardcoded merchant credentials** | Zero merchant keys or `service_role` secrets exist in frontend or Edge Function source code. Unconfigured gateways return honest HTTP `503 GATEWAY_NOT_CONFIGURED`. |

## 2. Database Privilege & Advisor Check
- **Supabase `get_advisors` (`security`):** `0 ERROR` findings after migration `20261225000012`.
- Only expected `WARN` lints (`0028`/`0029`) exist for intentional `SECURITY DEFINER` RPCs using explicit `SET search_path = ''` and internal auth checks.

## 3. Redaction Coverage
Both Edge Functions (`_shared/redaction.ts`) and PostgreSQL (`_redact_sensitive_json()`) sanitize:
- Keys matching `pass`, `passwd`, `password`, `secret`, `signature`, `token`, `authorization`, `api_key`, `private_key`, `cvv`, `pin`, `otp`, `cookie`.
- Card numbers (`card_no`, `cardNumber`, etc.) masked to `****` + last 4 digits.
- HTTP headers redacted before storage in `payment_webhook_events.http_headers_redacted`.
