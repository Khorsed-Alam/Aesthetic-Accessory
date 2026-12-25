# Database Architecture — Aesthetic Accessory

Verified against live Supabase project **`aesthetic-accessory`** (`bvloasjlfxspghgzumjc`, region `ap-south-1`, status `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.012`) on `2026-12-25`.

## 1. High-Level Metrics (Live Verified)

| Metric | Live Count | Notes |
| --- | ---: | --- |
| Applied Migrations | `8` | Remote versions `20261224184624`–`20261224185020` |
| Public Base Tables | `46` | All `46/46` have `rowsecurity = true` |
| Public Views | `1` | `public.storefront_products` (`security_invoker = true`) |
| Tables Missing RLS Policies | `0` | Every table has explicit least-privilege policies |
| RLS Policies (`public` / `storage`) | `150` / `11` | `161` total policies |
| Primary Keys | `46` | One per table |
| Foreign Keys | `56` | `55` intra-`public` + `1` `profiles.id → auth.users.id` |
| Unique Constraints | `25` | Plus partial unique indexes for NULL-safe keys (`inventory`, `cart_items`, `payments`, `coupons`, `newsletter_subscribers`, `reviews`, `carts`) |
| Check Constraints | `408` | Includes Postgres internal NOT NULL checks + domain invariants (`chk_orders_total_math`, `chk_inventory_reserved_lte_stock`, etc.) |
| Public Indexes | `177` | `pg_trgm` GIN on `products.name`, GIN on `shipping_zones.districts`, partial active/low-stock indexes, covering FK indexes |
| Custom Triggers (`public` + `auth`) | `44` | `updated_at`, auth user provisioning, email sync, immutable column guards, variant match, single-primary/default guards, order numbering & history |
| Public Functions | `21` | `21/21` set `search_path = ""` |
| Storage Buckets | `6` | All `6` configured with MIME allow-lists and byte limits (`0` uploaded objects currently) |
| Installed Extensions | `6` | `pgcrypto`, `pg_trgm`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`, `plpgsql` |

## 2. Domain Organization (46 Tables)

1. **Identity, RBAC & Audit (4):** `profiles`, `user_roles`, `addresses`, `admin_activity_logs`
2. **Catalog & Inventory (9 + 1 view):** `brands`, `categories`, `products`, `product_images`, `product_variants`, `inventory`, `inventory_transactions`, `product_tags`, `product_tag_assignments`, view `storefront_products`
3. **Shopping State (5):** `carts`, `cart_items`, `wishlists`, `wishlist_items`, `recently_viewed_products`
4. **Shipping & Marketing (6):** `shipping_zones`, `shipping_methods`, `coupons`, `promotions`, `banners`, `newsletter_subscribers`
5. **Orders, Payments & Refunds (10):** `orders`, `order_items`, `order_addresses`, `order_status_history`, `shipments`, `payment_methods`, `payments`, `payment_webhook_events`, `refunds`, `coupon_redemptions`
6. **Engagement, Content & Returns (12):** `reviews`, `review_images`, `contact_messages`, `faqs`, `notifications`, `notification_preferences`, `store_settings`, `pages`, `navigation_menus`, `social_links`, `return_requests`, `return_request_items`

## 3. Intentional Architecture Differences vs Generic Templates
- **`collections` / `collection_products`:** Handled cleanly via `categories.category_type` (`women`, `kids`, `general`) + `products.{is_featured,is_best_seller,is_new_arrival}` + `product_tags` / `product_tag_assignments`.
- **`product_attributes`:** Handled via typed `product_variants.{color,size,sku,price_adjustment}` + `products` copy + `product_tags`.
- **`inventory_movements` / `stock_adjustments`:** Unified in the append-only ledger `inventory_transactions` with enum `inventory_tx_type_enum` (`restock`, `sale`, `reservation`, `release`, `return`, `adjustment`, `damage`).
- **`shipping_addresses` / `billing_addresses`:** Unified as immutable order-time snapshots in `order_addresses` (`address_type`: `shipping` | `billing`).
- **`customer_preferences`:** Scoped to `notification_preferences`.
- **`testimonials`:** Served by approved `reviews` (and explicitly labeled placeholder copy on the Phase 03 storefront until live data connects).
- **Currency & Math Integrity:** Monetary columns use `numeric(12, 2)` defaulting to `BDT` (`upper(btrim(currency))`), with strict `CHECK` constraints (`orders.total_amount = round(subtotal - discount_amount + shipping_amount + tax_amount, 2)` and `order_items.line_total = round(unit_price * quantity, 2)`).
- **Race-Condition Safety:** Atomic `service_role`-only RPCs (`reserve_inventory_item`, `release_inventory_item`, `commit_inventory_sale`) use `SELECT ... FOR UPDATE` row locks.

## 4. Server-Side Boundaries & Future Phases
- **Guest carts:** Stay in browser `localStorage` (Zustand `aa-cart-v1`) until login; merged into `carts`/`cart_items` in Phase 07.
- **Order & payment creation:** Zero direct customer `INSERT`/`UPDATE`/`DELETE` policies on `orders`, `order_items`, `payments`, `inventory`, or `coupon_redemptions`. All mutations execute inside Supabase Edge Functions (`service_role`) in Phases 08–09.
- **Bangladesh payment rollout:** `cod`, `sslcommerz`, `bkash_manual`, and `nagad_manual` are seeded active; direct `bkash`, `nagad`, and `aamarpay` merchant APIs remain inactive until approved.
