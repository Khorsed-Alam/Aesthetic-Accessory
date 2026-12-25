# Phase 08 Test Results — Live Database, Concurrency & Browser QA

## 1. Live PostgreSQL Security & Integrity Suite (`9/9 PASS`)
Executed against live Supabase `bvloasjlfxspghgzumjc` (`ap-south-1`, PostgreSQL `17.12`):
- **T1 — Unauthenticated `anon` blocked:** `place_order` raised `42501 insufficient_privilege`.
- **T2a — Private coupon secrecy + cap math:** Direct `SELECT public.coupons` returned `0` rows; `validate_checkout_coupon('phase08test')` returned `valid: true, discount_amount: 300` (20% of `৳2,500` capped by `max_discount = 300`).
- **T2b — Non-COD gateway gated server-side:** `sslcommerz` raised `PAYMENT_METHOD_PHASE09_PENDING`.
- **T2c — Express restricted to Inside Dhaka:** `express` + `Chattogram` raised `EXPRESS_DHAKA_ONLY`.
- **T2d — BD phone validation:** `12345` raised `INVALID_BD_PHONE`.
- **T2e — Atomic COD placement + cart clear + stock reservation:** `subtotal=2500, discount_amount=300, shipping_amount=0, total_amount=2200`, cart empty, `stock=25, reserved=2`.
- **T3 — Idempotency deduplication:** Replaying `'idem-a-1'` returned `deduplicated: true` with identical `order_id`, zero duplicate rows or extra reservation.
- **T4 — Direct customer tampering & `per_user_limit`:** Direct `UPDATE orders SET total_amount = 1` affected `0` rows; `admin_update_order_status` threw `42501 FORBIDDEN`; second coupon attempt returned `USER_LIMIT_REACHED`.
- **T5 — Historical price snapshot immutability:** Mutating product price `1250 → 1999` left `order_items.unit_price = 1250`.
- **T6 — Cross-user isolation:** Customer B saw `0` rows across Customer A's `orders`, `order_items`, `order_addresses`; `cancel_own_order` threw `P0002 ORDER_NOT_FOUND`.
- **T7 — Admin state machine & stock commit:** Invalid jump `pending → delivered` rejected; `pending → confirmed → processing → shipped` committed `stock=23, reserved=0`; Customer A saw `0` internal notes and could not cancel `shipped` order (`ORDER_NOT_CANCELLABLE`).
- **T8 — Outside Dhaka shipping & self-cancel release:** Customer B ordered in `Chattogram` (`shipping_amount=120`) and cancelled via `cancel_own_order`, releasing coupon `used_count` (`2 → 1`) and reserved stock.
- **T9 — Insufficient stock rollback:** Attempting checkout with `cart_items.quantity = 5` and `stock_quantity = 2` raised `INSUFFICIENT_STOCK` cleanly.

## 2. True Concurrent Overselling Race Test (`PASS`)
- Stock temporarily set to `1` on `sample-kids-satin-bow-duo`.
- Two distinct customer sessions fired simultaneous HTTP `POST /rest/v1/rpc/place_order` requests via `Promise.all`.
- Result: **`ok=1`** (`AA-20261225-00001`, `৳380 + ৳60 = ৳440`), **`err=INSUFFICIENT_STOCK:Soft Satin Bow Clip Duo [SAMPLE]:0`**. Zero overselling.

## 3. Live Browser E2E & Responsive QA (`phase08_qa.mjs` — `22/22 PASS`)
- **Run 1 (`19/22`):** Caught real guest→user `syncOnLogin` vs `CheckoutPage` coupon race (`refreshServerCart()` fired while merge was in flight). Fixed in [cart.store.ts](file:///f:/Aesthetic%20Accessory/src/stores/cart.store.ts) and [CheckoutPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/checkout/CheckoutPage.tsx).
- **Run 2 (`22/22 PASS`, exit `0`):**
  - Guest blocked from `/account/orders` and `/checkout` (redirected to `/login`).
  - Guest adds `2×` necklace → `/cart` → login → guest cart merges → lands on `/checkout`.
  - Coupon `WELCOME10` validated server-side (`−৳200` capped).
  - Step 2 confirms Free shipping (`Inside Dhaka`), `Cash on Delivery` active, Phase 09 gateways gated, payable **`৳2,300`**.
  - Order confirmation rendered `#AA-20261225-00001`, `৳2,300`, cart badge reset to `0`.
  - `/account/orders` & `/account/orders/:id` render tracking timeline and persist across logout/login.
  - `/admin/orders` & `/admin/orders/:id`: live order displayed, `pending → confirmed` transition logged with note, staff-only internal note saved.
  - Responsive overflow checks (`scrollWidth - clientWidth = 0`): `/checkout` & `/account/orders/:id` at `1440×900`, `768×1024`, `390×844`, `320×700`; `/admin/orders` at `390×844`.
  - `CONSOLE_ERRORS: 0`, `PAGE_ERRORS: 0`, `FAILED_REQS: 0`.
- **Inspected screenshots:** under `<appDataDir>/brain/a5b246db-aa34-4422-8607-953d47e9c0f5/scratch/qa-phase08/` (`desktop_checkout_step1.png`, `desktop_checkout_step2.png`, `desktop_order_confirmation.png`, `desktop_order_detail.png`, `desktop_admin_orders.png`, `desktop_admin_order_detail.png`, `mobile_checkout.png`, `narrow_checkout.png`, `mobile_admin_orders.png`).

## 4. Build & Quality Verification (Final Post-Fix Run)
- `npm.cmd run format:check` — exit `0`
- `npm.cmd run typecheck` — exit `0`
- `npm.cmd run lint` — exit `0` (`0` errors, `0` warnings)
- `npm.cmd run build` — exit `0` (`vite v8.4.6`, `2648` modules, `722ms`, `0` chunk-size warnings)

## 5. Post-QA Cleanup Verification
`users_left=0`, `orders_left=0`, `items_left=0`, `notes_left=0`, `coupons_left=0`, `redemptions_left=0`, `carts_left=0`, `addresses_left=0`, `reserved_left=0`, `stock_drift=0`.
