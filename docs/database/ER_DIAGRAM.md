# Entity-Relationship Diagram — Aesthetic Accessory (Live Verified)

Reflects the actual verified **46 base tables** (`55` intra-`public` foreign keys + `1` cross-schema FK `public.profiles.id → auth.users.id`) on Supabase project `bvloasjlfxspghgzumjc` (PostgreSQL `17.12`).

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 id"
    PROFILES ||--o{ USER_ROLES : has
    PROFILES ||--o{ ADDRESSES : owns
    PROFILES ||--o{ ADMIN_ACTIVITY_LOGS : acts
    PROFILES ||--o| NOTIFICATION_PREFERENCES : configures
    PROFILES ||--o{ NOTIFICATIONS : receives
    PROFILES ||--o{ CARTS : owns
    PROFILES ||--o{ WISHLISTS : owns
    PROFILES ||--o{ RECENTLY_VIEWED_PRODUCTS : views
    PROFILES ||--o{ ORDERS : places
    PROFILES ||--o{ PAYMENTS : pays
    PROFILES ||--o{ PAYMENTS : verifies
    PROFILES ||--o{ REFUNDS : processes
    PROFILES ||--o{ REVIEWS : writes
    PROFILES ||--o{ RETURN_REQUESTS : requests
    PROFILES ||--o{ COUPON_REDEMPTIONS : redeems
    PROFILES ||--o{ INVENTORY_TRANSACTIONS : records
    PROFILES ||--o{ ORDER_STATUS_HISTORY : changes
    PROFILES ||--o{ STORE_SETTINGS : updates

    CATEGORIES ||--o{ CATEGORIES : parent_id
    CATEGORIES ||--o{ PRODUCTS : categorizes
    BRANDS ||--o{ PRODUCTS : brands
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_VARIANTS : defines
    PRODUCTS ||--o{ INVENTORY : tracks
    PRODUCT_VARIANTS ||--o{ INVENTORY : tracks
    INVENTORY ||--o{ INVENTORY_TRANSACTIONS : logs
    PRODUCTS ||--o{ PRODUCT_TAG_ASSIGNMENTS : tagged
    PRODUCT_TAGS ||--o{ PRODUCT_TAG_ASSIGNMENTS : assigns

    CARTS ||--o{ CART_ITEMS : contains
    PRODUCTS ||--o{ CART_ITEMS : added
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : selected

    WISHLISTS ||--o{ WISHLIST_ITEMS : contains
    PRODUCTS ||--o{ WISHLIST_ITEMS : saved
    PRODUCTS ||--o{ RECENTLY_VIEWED_PRODUCTS : viewed

    SHIPPING_ZONES ||--o{ ORDERS : prices
    SHIPPING_METHODS ||--o{ ORDERS : ships
    COUPONS ||--o{ ORDERS : discounts
    COUPONS ||--o{ COUPON_REDEMPTIONS : redeemed

    ORDERS ||--o{ ORDER_ITEMS : snapshots
    PRODUCTS ||--o{ ORDER_ITEMS : references
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : references
    ORDERS ||--o{ ORDER_ADDRESSES : snapshots
    ORDERS ||--o{ ORDER_STATUS_HISTORY : tracks
    ORDERS ||--o{ SHIPMENTS : ships_via
    ORDERS ||--o{ PAYMENTS : paid_by
    ORDERS ||--o{ REFUNDS : refunded_via
    PAYMENTS ||--o{ REFUNDS : refunds
    ORDERS ||--o{ COUPON_REDEMPTIONS : applies
    ORDERS ||--o{ RETURN_REQUESTS : returns
    RETURN_REQUESTS ||--o{ RETURN_REQUEST_ITEMS : includes
    ORDER_ITEMS ||--o{ RETURN_REQUEST_ITEMS : returned_item

    PRODUCTS ||--o{ REVIEWS : reviewed
    ORDER_ITEMS ||--o{ REVIEWS : verified_purchase
    REVIEWS ||--o{ REVIEW_IMAGES : attaches

    NAVIGATION_MENUS ||--o{ NAVIGATION_MENUS : parent_id
```

## Standalone Configuration & Inbox Tables (No Outbound FKs)
- `banners` — Promotional homepage/category banners
- `contact_messages` — Customer inquiry inbox
- `faqs` — Storefront FAQ entries
- `newsletter_subscribers` — Email newsletter subscriptions
- `pages` — CMS content pages (`about`, `privacy-policy`, `shipping-policy`, `return-policy`, `terms`)
- `payment_methods` — Public payment display configuration (no secrets)
- `payment_webhook_events` — Idempotent gateway callback ledger (`UNIQUE (gateway, event_id)`)
- `promotions` — Marketing campaign metadata
- `social_links` — Social profile links

## Read-Only View
- `storefront_products` (`WITH (security_invoker = true)`) — Active products excluding admin-only `cost_price`.
