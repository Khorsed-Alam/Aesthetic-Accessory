# Payment & Order Lifecycle — Aesthetic Accessory (Phase 09)

## 1. Payment Status State Machine
Enforced by database trigger `trg_payments_validate_transition` (`public.validate_payment_status_transition()`):

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> awaiting_verification
  pending --> paid
  pending --> failed
  pending --> cancelled
  awaiting_verification --> paid
  awaiting_verification --> failed
  awaiting_verification --> cancelled
  paid --> partially_refunded
  paid --> refunded
  partially_refunded --> partially_refunded
  partially_refunded --> refunded
  failed --> [*]
  cancelled --> [*]
  refunded --> [*]
```

- Terminal states `failed` and `cancelled` cannot transition to `paid`. Retrying a payment creates a **new** row with incremented `attempt_number` and a new `idempotency_key` via `record_payment_attempt()`.
- A `paid` payment cannot revert to `pending`, `failed`, or `cancelled`.
- Only one `paid` row may exist per `order_id` (`uq_payments_one_paid_per_order`).

## 2. Online Gateway vs. Cash on Delivery

| Stage | Cash on Delivery (`cod`) | Online Gateway (`sslcommerz` / `bkash` / `nagad` / `aamarpay`) |
| --- | --- | --- |
| Order placement (`place_order`) | Creates `pending` order + reserves inventory + creates `pending` `cod` payment | Creates `pending` order + reserves inventory (no payment marked paid) |
| Customer `cart_items` | Cleared immediately inside `place_order` | **Preserved** until verified `paid` |
| Gateway session init (`create-payment`) | Not applicable | Creates idempotent attempt row, calls official sandbox API, returns `redirectUrl` (or `503 GATEWAY_NOT_CONFIGURED`) |
| Verification (`payment-webhook` / `verify-payment`) | Collected on delivery | Always verifies server-to-server against gateway API before calling `finalize_verified_payment()` |
| On verified `paid` | — | Payment → `paid`; order → `confirmed` (if still `pending`); `cart_items` cleared; inventory reservation preserved (no double commit); logged in `payment_reconciliations` |
| On `failed` / `cancelled` | — | Payment attempt → `failed` / `cancelled`; order remains `pending` so customer may retry from `/account/orders/:id` or `/payment/*` |
| Refund (`admin_record_refund`) | Manual record | Staff records partial or full refund; validates remaining refundable balance; transitions payment to `partially_refunded` or `refunded` |

## 3. Reconciliation Flow
1. Admins can run batch reconciliation from `/admin/payments` (**Reconcile Pending**) or single-attempt reconciliation from `/admin/payments/:id` (**Verify / Reconcile**).
2. `reconcile-payments` queries up to 25 pending/awaiting online attempts, invokes the respective gateway verification API, and records the result in `payment_reconciliations` via `finalize_verified_payment(..., p_trigger_source => 'admin_manual')`.
3. Every reconciliation entry records `previous_status`, `resolved_status`, `gateway_status_raw`, `amount_matched`, `currency_matched`, `triggered_by`, and `created_at`.
