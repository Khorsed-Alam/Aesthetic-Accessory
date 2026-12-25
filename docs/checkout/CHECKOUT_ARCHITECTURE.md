# Checkout Architecture — Aesthetic Accessory (Phase 08)

## Design Principles
1. **Zero Client Trust:** `place_order` accepts **no** `user_id`, prices, subtotals, discounts, shipping fees, or totals from the browser. Every monetary figure is computed inside PostgreSQL from live tables.
2. **Authenticated Session Ownership:** `/checkout`, `/order-confirmation/:id`, `/account/orders`, and `/account/orders/:id` sit inside `<ProtectedRoute />`. Guests clicking **Proceed to Checkout** from `/cart` sign in via `/login?redirect=%2Fcheckout`, merge their guest bag into Supabase automatically via `useCartWishlistSync`, and land directly on `/checkout`.
3. **Sync-Race Safety:** `useCartStore.refreshServerCart()` skips when `isSyncing === true`, and `CheckoutPage` disables Coupon **Apply**, **Continue to Delivery & Payment**, and **Place Order** until guest-to-server cart merging finishes.
4. **Idempotent Submission:** A per-checkout `idempotencyKey` (`crypto.randomUUID()`) paired with `pg_advisory_xact_lock` and unique partial index `uq_orders_user_idempotency` guarantees repeated requests or double-clicks return `{ deduplicated: true }` without creating duplicate orders or double-reserving stock.

## Checkout Flow
1. **Step 1 — Delivery Information (`/checkout`):** Select saved address (`public.addresses`) or add a new Bangladesh address (Division → District → City/Upazila → Area/Thana → Street → 4-digit postal code → BD mobile regex `^(\+?88)?01[3-9]\d{8}$`). Optional **Save to address book** and delivery instructions.
2. **Coupon Validation (`validate_checkout_coupon` RPC):** Validates private or public coupon codes directly against the customer's server cart (`is_active`, `start_at`, `expires_at`, `min_order_amount`, `max_discount`, `usage_limit`, `per_user_limit`).
3. **Step 2 — Delivery & Payment:** Matches district strictly against active `public.shipping_zones` (`Inside Dhaka`, `Dhaka Suburbs`, `Outside Dhaka`). Express Dhaka (`shipping_methods.code = 'express'`) is gated to `Inside Dhaka` both in UI and on the server.
4. **Payment Boundary (Phase 08 vs Phase 09):** Active `public.payment_methods` are rendered dynamically from DB. **Cash on Delivery (`cod`)** is enabled; `sslcommerz`, `bkash_manual`, and `nagad_manual` are gated with `"Activates in Phase 09"` and rejected server-side (`PAYMENT_METHOD_PHASE09_PENDING`).
5. **Step 3 — Confirmation (`/order-confirmation/:id`):** Reads the persisted order snapshot through owner-only RLS, displaying order number (`AA-YYYYMMDD-00001`), line items, delivery address, payment state, and links to `/account/orders/:id`.

## Bangladesh Shipping Configuration (Live DB)
| Zone | Districts | Fee | Free Shipping Threshold | Est. Days |
| --- | --- | ---: | ---: | --- |
| Inside Dhaka | Dhaka | ৳60 | ৳1,500 | 1–2 business days |
| Dhaka Suburbs | Gazipur, Narayanganj, Savar, Keraniganj | ৳100 | ৳2,000 | 2–3 business days |
| Outside Dhaka | Major divisions + `Other` fallback | ৳120 | ৳2,500 | 3–5 business days |

Shipping methods: `standard` (`base_fee = ৳0`) and `express` (`base_fee = ৳60`, Inside Dhaka only).

## Key Files
- Migration: [20261225000011_checkout_orders_and_coupons.sql](file:///f:/Aesthetic%20Accessory/supabase/migrations/20261225000011_checkout_orders_and_coupons.sql)
- Schemas: [checkout.schema.ts](file:///f:/Aesthetic%20Accessory/src/schemas/checkout.schema.ts)
- Service: [checkout.service.ts](file:///f:/Aesthetic%20Accessory/src/services/checkout.service.ts)
- Pages: [CheckoutPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/checkout/CheckoutPage.tsx), [OrderConfirmationPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/checkout/OrderConfirmationPage.tsx)
