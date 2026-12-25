# Schema Reference — Aesthetic Accessory (Live Verified)

Live table inventory from Supabase project `bvloasjlfxspghgzumjc` (`public` schema, PostgreSQL `17.12`, audited `2026-12-25`). For exact column-by-column TypeScript types, see auto-generated [src/types/database.types.ts](../../src/types/database.types.ts).

## 1. Tables & Live Row Counts

| Table | RLS | Rows | Purpose / Notable Constraints & FKs |
| --- | :---: | ---: | --- |
| `profiles` | ON | 0 | 1:1 `auth.users.id`; never stores passwords; `trg_profiles_protect_columns` locks `id`, `created_at`, `email` |
| `user_roles` | ON | 0 | RBAC (`customer`, `staff`, `admin`), `UNIQUE (user_id, role)` |
| `addresses` | ON | 0 | Saved customer addresses; `trg_addresses_single_default` enforces single default |
| `admin_activity_logs` | ON | 0 | Append-only admin/staff audit log (`inet`, `jsonb`) |
| `brands` | ON | 1 | Brand records (`slug` lowercase unique) |
| `categories` | ON | 12 | Self-referencing hierarchy (`chk_categories_no_self_parent`), `category_type_enum` |
| `products` | ON | 4 | `[SAMPLE]` starter rows; `cost_price` column revoked from `anon`/`authenticated`; `pg_trgm` GIN on `name` |
| `product_images` | ON | 0 | Gallery assets; `trg_product_images_single_primary` enforces one primary image |
| `product_variants` | ON | 0 | Color/size/SKU variants with `price_adjustment` |
| `inventory` | ON | 4 | Generated `available_quantity = stock - reserved`; `CHECK (reserved_quantity <= stock_quantity)`; NULL-safe unique indexes |
| `inventory_transactions` | ON | 0 | Append-only stock movement ledger |
| `product_tags` | ON | 6 | Reusable storefront tags |
| `product_tag_assignments` | ON | 0 | Composite PK `(product_id, tag_id)` |
| `carts` | ON | 0 | Authenticated user carts (plus reserved server-only `session_id`) |
| `cart_items` | ON | 0 | `quantity > 0`; `validate_variant_matches_product` trigger |
| `wishlists` | ON | 0 | Named wishlists, `UNIQUE (user_id, name)` |
| `wishlist_items` | ON | 0 | `UNIQUE (wishlist_id, product_id)` |
| `recently_viewed_products` | ON | 0 | `UNIQUE (user_id, product_id)` |
| `shipping_zones` | ON | 3 | BD district arrays (`GIN`), `delivery_fee`, `free_shipping_threshold` |
| `shipping_methods` | ON | 2 | `standard`, `express` |
| `coupons` | ON | 0 | Upper-normalized unique code, percentage ≤ 100, date window checks |
| `promotions` | ON | 0 | Campaigns with date window check |
| `banners` | ON | 0 | Placed homepage/category banners |
| `newsletter_subscribers` | ON | 0 | Case-insensitive unique email |
| `orders` | ON | 0 | `BDT` default; `chk_orders_total_math`; `chk_orders_discount_lte_subtotal`; auto `AA-YYYYMMDD-NNNNN` number |
| `order_items` | ON | 0 | Immutable product/SKU/variant/price snapshots; `chk_order_items_line_total` |
| `order_addresses` | ON | 0 | Immutable `shipping`/`billing` snapshot; `UNIQUE (order_id, address_type)` |
| `order_status_history` | ON | 0 | Auto-populated by `trg_orders_log_status` |
| `shipments` | ON | 0 | Courier & tracking number/URL |
| `payment_methods` | ON | 7 | 4 active (`cod`, `sslcommerz`, `bkash_manual`, `nagad_manual`), 3 inactive (`bkash`, `nagad`, `aamarpay`) |
| `payments` | ON | 0 | `gateway_response` column revoked from `anon`/`authenticated`; unique `(gateway, gateway_transaction_id)` anti-reuse index |
| `payment_webhook_events` | ON | 0 | Idempotent `UNIQUE (gateway, event_id)` |
| `refunds` | ON | 0 | Refund records linked to `payments` & `orders` |
| `coupon_redemptions` | ON | 0 | `UNIQUE (coupon_id, order_id)` |
| `reviews` | ON | 0 | Rating `1–5`; `trg_reviews_protect_columns` locks status/verified flag |
| `review_images` | ON | 0 | Optional photos tied to reviews |
| `contact_messages` | ON | 0 | Public insert (`status='new'`), staff triage |
| `faqs` | ON | 4 | Seeded starter Q&As |
| `notifications` | ON | 0 | User notifications; `trg_notifications_protect_columns` lets users toggle only `is_read`/`read_at` |
| `notification_preferences` | ON | 0 | 1:1 per user preferences |
| `store_settings` | ON | 7 | 6 public (`is_public = true`), 1 private (`order_settings`) |
| `pages` | ON | 5 | Published page stubs (`about`, `privacy-policy`, `shipping-policy`, `return-policy`, `terms`) |
| `navigation_menus` | ON | 18 | Header/footer navigation seed |
| `social_links` | ON | 3 | Placeholder `facebook`, `instagram`, `whatsapp` |
| `return_requests` | ON | 0 | Return/exchange requests (`trg_return_requests_protect_columns`) |
| `return_request_items` | ON | 0 | `UNIQUE (return_request_id, order_item_id)`, `ON DELETE RESTRICT` |

## 2. Seed Data Reconciliation Note
Placeholder shipping figures differ between Phase 03 Stitch mock copy and live `seed.sql` (both labeled placeholders):
- Live `seed.sql`: `Inside Dhaka` `৳60` (free ≥ `৳1,500`), `Dhaka Suburbs` `৳100` (free ≥ `৳2,000`), `Outside Dhaka` `৳120` (free ≥ `৳2,500`).
- Phase 03 `src/data/policies.ts`: `Inside Dhaka` `৳60`, `Dhaka Suburbs` `৳80`, `Outside Dhaka` `৳120`, free above `৳1,500`.
Reconcile to confirmed business rates before enabling Phase 08 checkout.

## 3. View & Key Functions
- **View:** `public.storefront_products` (`security_invoker = true`) — exposes all active product columns except `cost_price`.
- **RBAC Helpers (`SECURITY DEFINER`, `search_path = ""`):** `current_user_has_role(app_role)`, `is_admin()`, `is_admin_or_staff()` (no `user_id` parameter; always inspect `auth.uid()`).
- **Admin RPCs (`anon`/`PUBLIC` revoked):** `get_admin_product_costs(uuid[])`, `get_admin_payment_gateway_response(uuid)` (both check `is_admin_or_staff()`).
- **Inventory RPCs (`service_role` only):** `reserve_inventory_item`, `release_inventory_item`, `commit_inventory_sale`.
- **Trigger Helpers:** `set_updated_at`, `generate_order_number`, `handle_new_user`, `handle_auth_user_email_sync`, `ensure_single_default_address`, `ensure_single_primary_product_image`, `validate_variant_matches_product`, `normalize_coupon_code`, `log_order_status_change`, `protect_profile_columns`, `protect_review_columns`, `protect_notification_columns`, `protect_return_request_columns`.
