# Cart Architecture — Aesthetic Accessory

## 1. Dual-Mode Storage Model
- **Guest mode (`mode: 'guest'`):** Persisted strictly in browser `localStorage` under `aa-cart-v1` (Zustand `persist` middleware, version `2`).
- **Authenticated mode (`mode: 'authenticated'`):** Authoritative source of truth is PostgreSQL `public.carts` + `public.cart_items`. Zustand `partialize` writes `items: []` while authenticated so **private server cart contents are never persisted in shared `localStorage`**.

## 2. Trusted Server Hydration & Calculations
Every mutation (`addToCart`, `updateCartItem`, `removeCartItem`, `mergeGuestCart`, `getCart`) re-hydrates rows from:
- `public.storefront_products` *(excludes `cost_price`)*
- `public.product_variants` *(price adjustments & active status)*
- `public.inventory` *(real `available_quantity` & `low_stock_threshold`)*
- `public.product_images` *(primary thumbnail fallback)*
- `public.categories` *(display label)*
- `public.shipping_zones` *(real delivery fee, free-shipping threshold, ETA)*

Client-submitted prices, discounts, and stock numbers are **never** trusted or stored in `cart_items`.

## 3. Concurrency & Optimistic UI
- Per-item `pendingKeys` array guards against duplicate concurrent mutations on the same product/variant key.
- Optimistic updates apply immediately and roll back cleanly to `prevItems` if Supabase rejects the write (e.g., `INSUFFICIENT_STOCK`, `OUT_OF_STOCK`, expired JWT, network failure).
- Responses verify `get().userId === userId` before committing state to eliminate cross-account stale writes after logout or account switch.

## 4. Database Schema & Server-Side Validation
- Existing Phase 04 tables reused unchanged (`carts`, `cart_items`, `uq_carts_user_id`, `uq_cart_items_no_variant`, `uq_cart_items_with_variant`, `cart_items_quantity_check`).
- Phase 07 migration `20261225000010_cart_stock_validation_and_privacy.sql` added `trg_cart_items_validate_stock` (`BEFORE INSERT OR UPDATE`) verifying active product, matching active variant, and `quantity <= available_quantity`.
