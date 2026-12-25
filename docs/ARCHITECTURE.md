# Aesthetic Accessory — Architecture & Implementation Reference

- **Brand Name:** Aesthetic Accessory
- **Bangla Slogan:** ছোটদের হাসি, বড়দের আস্থা।
- **English Tagline:** Where Beauty Meets Trust.
- **Currency:** Bangladeshi Taka (`BDT`, `৳`)
- **Primary Market:** Women & Kids accessories e-commerce in Bangladesh

> **Source of truth:** All 49 Google Stitch screen folders and `image_96ebd1.png/` stay untouched at the repository root as exact visual references alongside [aesthetic_accessory_design_system.md](../aesthetic_accessory_design_system.md).

---

## 1. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React + TypeScript + Vite |
| Styling & UI | Tailwind CSS, shadcn/ui, Lucide React |
| Routing | React Router |
| State & Data | TanStack Query (server state), Zustand (cart/wishlist/UI state) |
| Forms & Validation | React Hook Form + Zod |
| Backend & DB | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| Hosting | Vercel (frontend) + Supabase (backend) + GitHub (source control) |

---

## 2. Design Tokens (Standardized)

Core brand palette combined with accessible WCAG AA primary action token from `aesthetic_accessory_design_system.md`:

| Token | Hex | Usage |
| --- | --- | --- |
| `soft-blush-pink` | `#F8D7E3` | Featured bands, containers, accents |
| `light-pink` | `#FCEAF0` | Announcement bars, tonal cards |
| `rose-pink` | `#D96C91` | Brand accents, highlights, hover rings |
| `rose-gold` | `#C58B85` | Delicate metallic accents, dividers |
| `warm-white` | `#FFFAFC` | Primary page canvas |
| `dark-charcoal` | `#352B30` | Headings, body copy |
| `muted-gray` | `#82777D` | Secondary copy, outlines |
| `primary` (Deep Rose) | `#9D3C60` | Primary buttons with white text (`#FFFFFF`, WCAG AA) |
| `secondary` | `#83514C` | Secondary actions |
| `error` / `success` | `#BA1A1A` / `#176D28` | Form errors and confirmation states |

**Typography:** `Playfair Display` (headings), `Poppins` (body/UI), `Source Code Pro` (tabular prices, order numbers, SKUs).

---

## 3. Target Frontend Folder Structure (Phase 1)

```text
public/               # logo/, favicon/, assets/
src/
  assets/
  components/         # common/, layout/, header/, footer/, product/, category/, cart/, checkout/, admin/
  pages/              # home/, women/, kids/, category/, search/, product/, wishlist/, cart/, checkout/, auth/, account/, orders/, static/, admin/
  hooks/
  contexts/
  lib/                # supabase.ts, utils.ts, constants.ts
  services/           # auth, product, category, cart, wishlist, order, payment, review, admin
  stores/             # cart.store.ts, wishlist.store.ts, ui.store.ts
  types/
  schemas/
  routes/
  styles/
supabase/
  migrations/         # Ordered executable PostgreSQL migrations
  functions/          # Edge Functions (Phase 8–9)
  seed.sql            # Idempotent starter seed data
```

---

## 4. Stitch Screen → Route Mapping (49 Screens)

| Section | Routes / States | Stitch Reference Folders |
| --- | --- | --- |
| Storefront | `/`, `/women`, `/kids`, `/new-arrivals`, `/best-sellers`, `/offers` | `homepage/`, `women_s_collection/`, `kids_collection/`, `new_arrivals/`, `best_sellers/`, `special_offers_discounts/` |
| Shopping | `/products`, `/category/:slug`, `/search`, `/product/:slug`, `/product/pearl-necklace`, Quick View | `product_listing/`, `category_listing/`, `search_results/`, `product_details/`, `elegant_pearl_necklace_product_details/`, `quick_view_modal/` |
| Customer | `/wishlist`, `/cart`, `/checkout`, `/checkout/payment`, `/order-confirmation/:orderNumber` | `wishlist/`, `shopping_bag/`, `checkout_step_1_information/`, `checkout_step_2_delivery_payment/`, `order_confirmation/` |
| Account | `/login`, `/register`, `/forgot-password`, `/account`, `/account/profile`, `/account/addresses` | `customer_login/`, `customer_registration/`, `forgot_password/`, `my_account_dashboard/`, `edit_profile/`, `address_book/` |
| Orders & Reviews | `/account/orders`, `/account/orders/:id`, `/track-order`, `/reviews` | `my_orders/`, `order_details/`, `order_tracking/`, `customer_reviews/` |
| Info & Policies | `/about`, `/contact`, `/faq`, `/privacy-policy`, `/shipping-policy`, `/return-policy`, `/terms` | `about_us/`, `contact_us/`, `frequently_asked_questions/`, `privacy_policy/`, `shipping_delivery_policy/`, `return_exchange_policy/`, `terms_conditions/` |
| Admin | `/admin`, `/admin/products`, `/admin/orders`, `/admin/customers`, `/admin/settings` | `admin_dashboard/`, `admin_product_management/`, `admin_order_management/`, `admin_customer_management/`, `admin_store_settings_content_management/` |
| UI States | 404, loading, empty cart/wishlist, no orders/search, network error, out of stock, payment failed, form success | `404_page_not_found/`, `general_loading_state/`, `empty_shopping_cart/`, `empty_wishlist/`, `no_orders_yet/`, `no_search_results/`, `network_error/`, `product_out_of_stock/`, `payment_failed/`, `successful_form_submission/` |

---

## 5. Supabase Database Architecture (46 Tables)

All migrations live in `supabase/migrations/`:

1. `20261225000001_extensions_enums_helpers.sql` — Extensions (`pgcrypto`, `pg_trgm`), enums, `set_updated_at()`, `order_number_seq`, `generate_order_number()`
2. `20261225000002_users_and_roles.sql` — `profiles`, `user_roles`, `addresses`, `admin_activity_logs`, role helpers (`current_user_has_role`, `is_admin`, `is_admin_or_staff`), `handle_new_user()` trigger
3. `20261225000003_catalog_and_inventory.sql` — `brands`, `categories`, `products`, `product_images`, `product_variants`, `inventory`, `inventory_transactions`, `product_tags`, `product_tag_assignments`, `storefront_products` view, `get_admin_product_costs()`
4. `20261225000004_shopping_marketing_delivery.sql` — `carts`, `cart_items`, `wishlists`, `wishlist_items`, `recently_viewed_products`, `shipping_zones`, `shipping_methods`, `coupons`, `promotions`, `banners`, `newsletter_subscribers`
5. `20261225000005_orders_and_payments.sql` — `orders`, `order_items`, `order_addresses`, `order_status_history`, `shipments`, `payment_methods`, `payments`, `payment_webhook_events`, `refunds`, `coupon_redemptions`, atomic `service_role` inventory RPCs (`reserve_inventory_item`, `release_inventory_item`, `commit_inventory_sale`)
6. `20261225000006_engagement_and_content.sql` — `reviews`, `review_images`, `contact_messages`, `faqs`, `notifications`, `notification_preferences`, `store_settings`, `pages`, `navigation_menus`, `social_links`, `return_requests`, `return_request_items`
7. `20261225000007_rls_and_storage.sql` — `ENABLE ROW LEVEL SECURITY` on all 46 tables, 161 least-privilege InitPlan-optimized policies, 6 Storage buckets, and `storage.objects` policies
8. `20261225000008_harden_admin_rpcs.sql` — Revokes `PUBLIC`/`anon` `EXECUTE` on `get_admin_product_costs` and `get_admin_payment_gateway_response`

> **Connected Supabase Project:** `aesthetic-accessory` (`bvloasjlfxspghgzumjc`, region `ap-south-1`, Postgres 17.12). All 8 migrations and `seed.sql` are applied and live-verified.

### Important Security Details

1. **Column-level protection on `products.cost_price` and `payments.gateway_response`:**
   PostgreSQL RLS is row-level, not column-level. Direct `SELECT` privileges on `products.cost_price` and `payments.gateway_response` are revoked from `anon` and `authenticated`.
   - Frontend catalog queries MUST select from `public.storefront_products` or pass explicit column names excluding `cost_price` (calling `.select('*')` on `products` will return `42501 permission denied`).
   - Admins read `cost_price` via `public.get_admin_product_costs()` (`SECURITY DEFINER`, guarded by `public.is_admin_or_staff()`).
   - Customer payment history queries MUST pass explicit columns excluding `gateway_response`.
2. **Non-enumerable role helpers:**
   `current_user_has_role(role)`, `is_admin()`, and `is_admin_or_staff()` take no `user_id` argument and always inspect `auth.uid()`, preventing anonymous role probing.
3. **Server-side order & payment integrity:**
   Customers have zero direct `INSERT`/`UPDATE`/`DELETE` policies on `orders`, `order_items`, `payments`, `inventory`, or `coupon_redemptions`. All order creation, price/coupon validation, inventory reservation, and payment status updates MUST run inside Edge Functions using `service_role`.
4. **Bangladesh payment rollout:**
   - **Launch Phase 1:** `cod` (Cash on Delivery), `sslcommerz` (sandbox → live), `bkash_manual` / `nagad_manual` (manual TrxID verification with unique `(gateway, gateway_transaction_id)` anti-reuse index).
   - **Future Phase 2:** Direct `bkash`, `nagad`, and `aamarpay` merchant APIs are already supported in enums and `payment_methods` (inactive until credentials are configured in Edge Function secrets).
5. **Webhook idempotency:**
   `payment_webhook_events` enforces `UNIQUE (gateway, event_id)`. Gateways must be verified server-side before transitioning any order to `paid`.
6. **Guest carts & orders:**
   Guest carts stay in local browser state (Zustand) until login, then merge into the authenticated user's `carts` row. Anonymous `session_id` carts are not exposed through client RLS. Guest orders store `guest_email`/`guest_phone` and are accessed via server-side lookup Edge Function verifying order number + phone.

---

## 6. Storage Buckets

| Bucket | Public | Size Limit | Write Policy | Read Policy |
| --- | --- | --- | --- | --- |
| `product-images` | Yes | 5 MB | Admin/staff | Public |
| `category-images` | Yes | 5 MB | Admin/staff | Public |
| `banners` | Yes | 8 MB | Admin/staff | Public |
| `site-assets` | Yes | 5 MB | Admin/staff | Public |
| `avatars` | Yes | 2 MB | Owner (`{uid}/...`) | Public |
| `review-images` | Yes* | 5 MB | Authenticated owner (`{uid}/...`) | Metadata: approved reviews, owner, admin/staff |

> \*In Supabase Storage, `public = true` allows direct `/object/public/` URLs to bypass SELECT RLS. If unapproved review photos must remain private until moderation, switch `review-images` to `public = false` and serve approved photos via signed URLs or a separate approved-media bucket.

---

## 7. Planned Edge Functions (Phase 8–9)

| Function | Responsibility |
| --- | --- |
| `create-order` | Server-side total/price/coupon calculation, order + snapshot creation, atomic inventory reservation |
| `apply-coupon` | Validate coupon eligibility, min order, limits, and discount preview |
| `payment-initiate` | Create SSLCOMMERZ session (or manual TrxID record for bKash/Nagad manual) |
| `payment-webhook` | Verify SSLCOMMERZ IPN signature, ensure idempotency, validate amount, commit sale & mark `paid` |
| `verify-payment` | Server-side transaction validation API call & admin manual TrxID approval |
| `cancel-order` | Validate cancellable status, cancel order, release reserved/committed inventory |
| `update-order-status` | Admin/staff status transitions + shipment tracking |
| `create-refund` | Admin refund workflow |
| `send-notification` | Order confirmation, shipping, and low-stock notifications |
| `track-order` | Rate-limited order lookup using `order_number` + `phone` |

---

## 8. Implementation Roadmap

1. **Phase 1 — Project setup** (React, TypeScript, Vite, Tailwind, shadcn/ui, React Router, folder structure)
2. **Phase 2 — Design system** (tokens, fonts, buttons, cards, header, footer, responsive shell)
3. **Phase 3 — Storefront UI** (Home, Women, Kids, Category, Search, Product Details, Quick View, static pages)
4. **Phase 4 — Database** *(Current: migrations, RLS, Storage, seed SQL ready to apply to Supabase)*
5. **Phase 5 — Authentication** (register, login, logout, forgot password, profile, addresses, RBAC)
6. **Phase 6 — Product management** (listing, filters, sort, search, variants, images, inventory)
7. **Phase 7 — Shopping system** (cart, wishlist, recently viewed, guest cart merge)
8. **Phase 8 — Checkout & orders** (address, shipping zones, coupon, `create-order`, tracking)
9. **Phase 9 — Payment integration** (COD, SSLCOMMERZ sandbox → live, manual bKash/Nagad verification, webhooks, refunds)
10. **Phase 10 — Admin dashboard** (overview, products, categories, inventory, orders, payments, customers, coupons, reviews, returns, banners, settings, logs)
11. **Phase 11 — Testing & security** (RLS tests, race conditions, webhook idempotency, mobile QA, bundle secret audit)
12. **Phase 12 — Production deployment** (Vercel + Supabase production, domain, SSL, backups, monitoring)

---

## 9. How to Apply the Migrations to Supabase

- **Option A (Supabase CLI):** Install Supabase CLI, run `supabase link --project-ref <ref>`, then `supabase db push` (and run `supabase/seed.sql` manually in staging/dev).
- **Option B (Supabase SQL Editor):** Execute files in `supabase/migrations/` strictly in numeric order (`000001` → `000007`), then optionally run `supabase/seed.sql` for sample starter data.
- **First Admin User:** Register your account via Supabase Auth, then run once in SQL Editor as `postgres`:
  ```sql
  INSERT INTO public.user_roles (user_id, role)
  SELECT id, 'admin'::public.app_role
  FROM auth.users
  WHERE email = 'your-admin-email@example.com'
  ON CONFLICT (user_id, role) DO NOTHING;
  ```

---

## 10. Pre-Launch Security & Testing Checklist

- [ ] Customer register, login, logout, and password reset work end-to-end.
- [ ] Products and categories load from Supabase; `cost_price` is unreachable from `anon`/customer JWT.
- [ ] Variants and stock reservations remain accurate under concurrent checkout.
- [ ] Cart & wishlist persist and guest cart merges cleanly on login.
- [ ] Coupon validation and order total calculation run exclusively server-side.
- [ ] Duplicate payment webhooks do not create duplicate payments or orders.
- [ ] Failed/cancelled orders release reserved stock atomically.
- [ ] Reusing a manual bKash/Nagad TrxID is rejected by unique constraint.
- [ ] Customers cannot read another customer's orders, addresses, cart, or payments.
- [ ] Non-admins cannot access admin RPCs, tables, or Storage write policies.
- [ ] Zero `service_role` or gateway secrets appear in the frontend bundle.
- [ ] Privacy, shipping, return, and terms pages are complete and responsive on mobile/tablet/desktop.
