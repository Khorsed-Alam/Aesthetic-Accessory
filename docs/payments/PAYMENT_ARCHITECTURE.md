# Payment Architecture — Aesthetic Accessory (Phase 09)

## 1. Design Principles
- **Server-authoritative verification:** Neither browser redirects nor URL query parameters (`/payment/success?...`) nor client callbacks can ever mark an order or payment as `paid`.
- **Sandbox-first, zero hardcoded secrets:** All four official Bangladesh payment gateways (`SSLCOMMERZ`, `bKash`, `Nagad`, `aamarPay`) default to official sandbox endpoints and read merchant credentials strictly from Supabase Edge Function environment secrets.
- **Honest unconfigured behavior:** If merchant sandbox credentials are absent, Edge Functions return HTTP `503` with `error: "GATEWAY_NOT_CONFIGURED"` and the exact `missingEnv` array. The frontend never fabricates a successful payment.
- **Strict cart preservation:** Online gateway orders keep `cart_items` intact during `place_order`. The cart is cleared only inside `finalize_verified_payment()` once the gateway server-to-server verification confirms `paid`. Cash on Delivery (`cod`) preserves Phase 08 behavior and clears the cart on order placement.

## 2. End-to-End Architecture

```mermaid
flowchart LR
  UI["React Checkout & Status UI"] -->|"1. place_order()"| DB[("PostgreSQL + RLS")]
  UI -->|"2. POST create-payment"| CP["Edge: create-payment (JWT)"]
  CP -->|"3. record_payment_attempt()"| DB
  CP -->|"4. Session Init"| GW["SSLCOMMERZ / bKash / Nagad / aamarPay"]
  GW -->|"5. Hosted Checkout Redirect"| UI
  GW -->|"6. IPN / Return Callback"| WH["Edge: payment-webhook"]
  WH -->|"7. Server-to-Server Verify"| GW
  WH -->|"8. finalize_verified_payment()"| DB
  UI -->|"9. get_customer_payment_status()"| DB
  ADM["Admin Payments UI"] -->|"reconcile-payments (Staff JWT)"| REC["Edge: reconcile-payments"]
  REC -->|"Verify Pending"| GW
  REC -->|"finalize_verified_payment()"| DB
```

## 3. Database Layer (`20261225000012_payment_gateway_integration.sql`)
- **`public.payment_methods`:** Activated `cod` (1), `sslcommerz` (2), `bkash` (3), `nagad` (4), `aamarpay` (5); disabled placeholder `bkash_manual` and `nagad_manual`.
- **`public.payments` extensions:**
  - `attempt_number` (`> 0`), `idempotency_key`, `gateway_session_id`, `gateway_redirect_url`, `environment` (`sandbox` | `live`), `failure_reason`, `reconciled_at`, `reconciled_by`.
  - Unique partial index `uq_payments_order_idempotency` on `(order_id, idempotency_key)`.
  - Unique partial index `uq_payments_one_paid_per_order` preventing duplicate `paid` records per order.
  - Column privilege revocation: `gateway_response` is revoked from `PUBLIC`, `anon`, and `authenticated`.
- **`public.payment_webhook_events`:** Linked to `payment_id` and `order_id`, stores `http_headers_redacted`, enforces unique `(gateway, event_id)` idempotency, staff-only `SELECT` policy (`webhook_events_select_staff`).
- **`public.payment_reconciliations`:** Append-only audit table with RLS enabled (`anon` revoked, staff-only `SELECT`/`INSERT`).
- **Triggers & Helpers:**
  - `trg_payments_validate_transition` (`validate_payment_status_transition()`).
  - `_redact_sensitive_json()` (revoked from all client roles).
  - `get_admin_payment_gateway_response()` (staff-only redacted JSON + masked `card_no`).
- **RPCs:**
  - `place_order()` — upgraded to accept `cod`, `sslcommerz`, `bkash`, `nagad`, `aamarpay`; clears `cart_items` only for `cod`.
  - `record_payment_attempt()` — `service_role` only.
  - `finalize_verified_payment()` — `service_role` only; checks amount/currency match, confirms order, clears cart only on verified `paid`, avoids double-committing inventory, logs reconciliation record.
  - `get_customer_payment_status()` — `authenticated`, owner-or-staff scoped lookup for `/payment/*`.
  - `admin_record_refund()` — `authenticated`, strictly staff-only, blocks over-refunds, updates `payments.payment_status` to `partially_refunded` or `refunded`.
- **Follow-up Migration #13 (`20261225000013_grant_payments_new_columns.sql`):**
  - Explicitly granted `SELECT` on the 8 new non-secret columns of `public.payments` (`attempt_number`, `idempotency_key`, `gateway_session_id`, `gateway_redirect_url`, `environment`, `failure_reason`, `reconciled_at`, `reconciled_by`) to `authenticated` (caught during live Admin browser QA when PostgREST returned `403`).
  - Re-asserted `gateway_response` revocation from `PUBLIC`, `anon`, and `authenticated`.
  - Defense-in-depth: revoked `ALL` table privileges for `anon` on `public.payment_webhook_events` and `public.refunds`.

## 4. Supabase Edge Functions (`bvloasjlfxspghgzumjc`)
| Function | `verify_jwt` | Responsibility |
| --- | --- | --- |
| `create-payment` | `true` | Validates order ownership, creates idempotent attempt via `record_payment_attempt`, calls gateway sandbox init API, returns `redirectUrl` or honest `503 GATEWAY_NOT_CONFIGURED` |
| `verify-payment` | `true` | Server-to-server verification triggered by customer return callback parameters or retry check; updates DB via `finalize_verified_payment` |
| `payment-webhook` | `false` | Public gateway IPN & return callback endpoint; optional `PAYMENT_WEBHOOK_SECRET` timing-safe check on IPN, logs idempotent event in `payment_webhook_events`, verifies server-to-server before finalizing, redirects `303` on return |
| `reconcile-payments` | `true` | Staff-only batch or single-payment reconciliation against gateway APIs |

## 5. Frontend Architecture
- **Service layer (`src/services/payments/`):**
  - [payment.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/payment.service.ts) — shared Edge Function client, `supabaseEnv` guard, admin KPIs/list/detail/refund APIs, error mapping.
  - [sslcommerz.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/sslcommerz.service.ts), [bkash.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/bkash.service.ts), [nagad.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/nagad.service.ts), [aamarpay.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/aamarpay.service.ts) — gateway metadata & typed adapters.
  - [payment-verification.service.ts](file:///f:/Aesthetic%20Accessory/src/services/payments/payment-verification.service.ts) — calls `verify-payment` when return tokens exist, then always reads authoritative `get_customer_payment_status`.
- **Routes:**
  - Customer: `/checkout`, `/payment/success`, `/payment/failed`, `/payment/cancelled`, `/payment/pending`, `/account/orders/:id`.
  - Admin (protected by `<AdminRoute />` + RLS): `/admin/payments`, `/admin/payments/:id`.
