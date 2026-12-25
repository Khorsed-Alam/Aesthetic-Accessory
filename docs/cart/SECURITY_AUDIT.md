# Cart & Wishlist Security Audit — Phase 07

## 1. Migration Applied
- **`supabase/migrations/20261225000010_cart_stock_validation_and_privacy.sql`** (forward-only, applied live to `bvloasjlfxspghgzumjc`):
  1. Added `public.validate_cart_item_stock()` (`SECURITY DEFINER`, `SET search_path = ''`) and trigger `trg_cart_items_validate_stock` (`BEFORE INSERT OR UPDATE` on `public.cart_items`) enforcing active product, matching active variant, and `NEW.quantity <= available_quantity`.
  2. Replaced `*_select_own_or_admin` policies on `carts`, `cart_items`, `wishlists`, and `wishlist_items` with **owner-only** `*_select_own` policies so admins/staff do not receive unnecessary private customer shopping data.

## 2. Passed Live Checks (`execute_sql`)
| Security Check | Result |
| --- | --- |
| `trg_cart_items_validate_stock` rejects `quantity = 999` (`> 25`) | **PASS** (`23514`) |
| Invalid / nonexistent `product_id` rejected | **PASS** (`23514`/`23503`) |
| Duplicate `(cart_id, product_id)` blocked (`uq_cart_items_no_variant`) | **PASS** (`23505`) |
| Duplicate `(wishlist_id, product_id)` blocked (`uq_wishlist_items_pair`) | **PASS** (`23505`) |
| `anon` reads `carts` / `wishlists` | **PASS** (`0` rows) |
| `anon` inserts into `carts` | **PASS** (`42501 insufficient_privilege`) |
| Customer A reads/deletes Customer B's `carts`, `cart_items`, `wishlists`, `wishlist_items` | **PASS** (`0` rows) |
| **Admin** reads Customer B's private `carts`, `cart_items`, `wishlists`, `wishlist_items` | **PASS** (`0` rows — owner-only enforced) |
| Browser `localStorage` leaks authenticated user items | **PASS** (`cartLen: 0`, `wishLen: 0` post-merge) |
| Logout clears in-memory cart/wishlist state | **PASS** (empty guest state immediately after sign-out) |

## 3. Residual Notes
- `cart_items` and `wishlist_items` do not store prices or discounts; all totals are recomputed from live `public.storefront_products`, `product_variants`, and `shipping_zones` (and will be re-validated server-side again during Phase 08 checkout/order creation).
- Zero `service_role` keys exist in frontend code.
