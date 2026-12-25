# Phase 09 Test Results — Bangladesh Payment Gateway Integration

- **Project:** Aesthetic Accessory (`bvloasjlfxspghgzumjc`, `ap-south-1`, PostgreSQL `17.12.0.012`)
- **Date:** 2026-12-25
- **Migrations Applied:** `13` (`000001`–`000013`)
- **Edge Functions Deployed (`ACTIVE` v1):** `create-payment`, `verify-payment`, `payment-webhook`, `reconcile-payments`

---

## 1. Live PostgreSQL Security & Integrity Suite (`10/10 PASS`)
| # | Test | Result |
| --- | --- | --- |
| T1 | `anon` denied on `payment_reconciliations` & `get_customer_payment_status`; `authenticated` denied on `finalize_verified_payment` | PASS |
| T2 | Cross-user isolation (`payments` `0` rows, `get_customer_payment_status` `found: false`) | PASS |
| T3 | `record_payment_attempt` ownership check, `idempotency_key` deduplication, `attempt_number` increment (`1 → 2`) | PASS |
| T4 | Amount mismatch (`999` vs `2500`) rejected (`AMOUNT_OR_CURRENCY_MISMATCH`), cart kept intact | PASS |
| T5 | Verified `paid` confirms order (`pending → confirmed`), clears cart only now, no double inventory commit (`stock=25, reserved=2`), replay `deduplicated: true` | PASS |
| T6 | Duplicate `paid` payment on same order blocked by `uq_payments_one_paid_per_order` | PASS |
| T7 | Invalid transitions (`paid → failed`, `failed → paid`) blocked by `trg_payments_validate_transition` | PASS |
| T8 | Direct `SELECT gateway_response` denied (`42501`); `get_admin_payment_gateway_response` redacts `store_passwd`/`nested.app_secret` to `"[REDACTED]"` and masks `card_no` to `************1234` | PASS |
| T9 | `admin_record_refund` forbidden for customer (`42501`), over-refund rejected, partial `500` → `partially_refunded`, remaining `2000` → `refunded` | PASS |
| T10 | Duplicate `(gateway, event_id)` blocked in `payment_webhook_events` | PASS |

## 2. Live Edge Function HTTP Security Suite (`14/14 PASS`)
Executed via `phase09_qa.mjs edge` against `https://bvloasjlfxspghgzumjc.supabase.co/functions/v1/*`:
- `401` on unauthenticated `POST` to `create-payment`, `verify-payment`, `reconcile-payments`.
- `403` on non-admin customer `POST` to `reconcile-payments`.
- `place_order` (`sslcommerz`) created pending order and preserved `cart_items` (`count=1`).
- Honest `503 GATEWAY_NOT_CONFIGURED` with exact `missingEnv` list returned for `sslcommerz`, `bkash`, `nagad`, and `aamarpay` (zero fake success).
- `payment-webhook` IPN refused to fake-verify without credentials (`503 GATEWAY_NOT_CONFIGURED`) and deduplicated replay of the same `event_id` (`200`, `duplicate: true`).
- `payment-webhook?gateway=sslcommerz&mode=return&outcome=cancelled` redirected `303` to `http://localhost:5173/payment/cancelled?...`.
- Admin `reconcile-payments` returned `200`, checked `3` pending attempts, and reported honest `GATEWAY_NOT_CONFIGURED` per item.

## 3. Defects Caught & Fixed During Live Browser QA
1. **PostgreSQL column privilege gap on `public.payments` (CRITICAL — Fixed via Migration #13):**
   - Initial browser QA returned `7` HTTP `403` responses on `/rest/v1/payments`, leaving `/admin/payments` loading and `/admin/payments/:id` showing `"Payment Not Found"` (`22/23 PASS`).
   - Root cause: `public.payments` already used column-level `SELECT` grants (to protect `gateway_response`), so PostgreSQL did not auto-grant `SELECT` on the 8 new columns added in Migration #12 (`attempt_number`, `idempotency_key`, `gateway_session_id`, `gateway_redirect_url`, `environment`, `failure_reason`, `reconciled_at`, `reconciled_by`).
   - Fix: Applied forward-only migration [20261225000013_grant_payments_new_columns.sql](file:///f:/Aesthetic%20Accessory/supabase/migrations/20261225000013_grant_payments_new_columns.sql), kept `gateway_response` strictly revoked from `PUBLIC`/`anon`/`authenticated`, and revoked `anon` table privileges on `payment_webhook_events` and `refunds`.
2. **Checkout notice visibility polish (`CheckoutPage.tsx`):**
   - Updated Step 2 subtitle to reference selecting a preferred payment method instead of only Cash on Delivery.
   - Added `window.scrollTo({ top: 0, behavior: 'auto' })` after setting `gatewayNotice` so the honest unconfigured-sandbox banner immediately scrolls into view when submitted from the bottom of Step 2.

## 4. Final Live Browser E2E & Responsive QA (`23/23 PASS`)
Executed via `phase09_qa.mjs browser` against `vite preview` + headless Chromium after Migration #13:
- **Functional:** All 5 DB payment methods visible, SSLCOMMERZ honest sandbox-not-configured notice & cart preserved, COD regression succeeds (`/order-confirmation/...`), `/payment/success` tamper-blocks failed payment (`Payment Not Verified Yet`), `/payment/failed`, `/payment/success` (DB-verified `paid`), `/payment/cancelled`, `/payment/pending`, `/admin/payments` KPIs & transaction table (`9` rows populated), `/admin/payments/:id` secret redaction (`[REDACTED]`, `************4242`, raw secret absent) & reconciliation log.
- **Responsive Overflow (`scrollWidth - clientWidth <= 1`):** `delta=0` across all 4 viewports (`1440×900`, `768×1024`, `390×844`, `320×700`) for `/checkout`, `/payment/success`, and `/admin/payments`.
- **Errors:** `CONSOLE_ERRORS: 0`, `PAGE_ERRORS: 0`, `UNEXPECTED_FAILED_REQS: 0`, `EXPECTED_503_REQS: 1` (`create-payment` unconfigured sandbox).
- **Captured Screenshots (all visually inspected):**
  - `desktop_checkout_gateways.png`, `desktop_checkout_gw_notice.png`, `desktop_payment_tamper_blocked.png`, `desktop_payment_success.png`, `desktop_admin_payments.png`, `desktop_admin_payment_detail.png`, `mobile_checkout_gateways.png`, `mobile_admin_payments.png`.

## 5. Build & Static Checks (After Final `CheckoutPage.tsx` Edit)
- `npm.cmd run format:check` — exit `0`
- `npm.cmd run typecheck` — exit `0`
- `npm.cmd run lint` — exit `0` (`0` errors, `0` warnings)
- `npm.cmd run build` — exit `0` (`vite v8.4.6`, `2657` modules, `770ms`, `0` chunk warnings; entry `index-BAnmjmG6.js` `110.23 kB` / `29.65 kB` gzip; `CheckoutPage` `33.25 kB`; `PaymentStatusPage` `9.30 kB`; `AdminPaymentsPage` `10.42 kB`; `AdminPaymentDetailPage` `12.72 kB`)

## 6. Post-QA Security Advisors & Cleanup Verification
- **`get_advisors` (`security`):** `0 ERROR` findings (expected `WARN` lints `0028`/`0029` for intentional `SECURITY DEFINER` RPCs + `auth_leaked_password_protection` external auth toggle).
- **Column Privilege Verification:** `anon` denied (`false`) on all 4 payment tables (`payments`, `payment_webhook_events`, `payment_reconciliations`, `refunds`); `auth_gw_resp_leak = 0`; `auth_missing_pay_cols = 0`.
- **Database Cleanup Verified:** `users=0`, `profiles=0`, `orders=0`, `payments=0`, `webhook_events=0`, `reconciliations=0`, `refunds=0`, `carts=0`, `cart_items=0`, `addresses=0`, `notifications=0`, `inv_tx=0`, `min_stock=25`, `max_reserved=0`.

## 7. Not Verified (External Blocker)
- Live third-party hosted checkout redirect, OTP/PIN sandbox completion, real gateway IPN callback, and live gateway API refund calls for **SSLCOMMERZ**, **bKash**, **Nagad**, and **aamarPay** cannot be executed until merchant sandbox secrets are configured in Supabase Edge Function secrets (see [GATEWAY_SETUP.md](file:///f:/Aesthetic%20Accessory/docs/payments/GATEWAY_SETUP.md)).
