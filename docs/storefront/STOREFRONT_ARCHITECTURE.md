# Storefront Architecture — Phase 03

## 1. Routing & Code Splitting
All customer-facing pages are registered inside `src/routes/index.tsx` as children of `MainLayout` (which renders the shared `Header`, `Footer`, and `ScrollRestoration`).

Every page module is loaded via `React.lazy()` and wrapped in `<Suspense fallback={<LoadingFallback />}>`, keeping the initial JavaScript bundle lean and splitting each page into its own Vite chunk.

- Static collection routes (`/women`, `/kids`, `/new-arrivals`, `/best-sellers`, `/offers`) and dynamic routes (`/collections/:slug`, `/category/:slug`) all share **one reusable `CollectionPage` component**.
- Product detail routes support both `/products/:slug` (canonical) and `/product/:slug` (alias) using `ProductDetailsPage`.
- Store policies (`/shipping-policy`, `/return-policy`, `/privacy-policy`, `/terms`) share **one reusable `PolicyPage` component**.

## 2. State Management (Zustand + `localStorage`)
Client-side cart and wishlist state live under `src/stores/`:

- **`src/stores/cart.store.ts` (`useCartStore`, key `aa-cart-v1`):**
  - Stores line items keyed by `${productId}::${variantId}` (or `productId` when no variant exists).
  - Keeps minimal display snapshots (`name`, `slug`, `imageUrl`, `categoryLabel`, `variantLabel`, `unitPrice`, `compareAtPrice`, `availability`).
  - Selectors: `selectCartCount`, `selectCartSubtotal`, `selectCartSavings`.
  - Phase 07/08 migration path: sync/merge guest `localStorage` cart into Supabase `carts` & `cart_items` on login; compute authoritative prices and totals server-side inside Edge Functions before order creation.
- **`src/stores/wishlist.store.ts` (`useWishlistStore`, key `aa-wishlist-v1`):**
  - Stores `{ productId, addedAt }[]` with `toggleItem`, `addItem`, `removeItem`, `clearWishlist`.
  - Phase 07 migration path: hydrate and mutate Supabase `wishlists` & `wishlist_items`.
- **`MainLayout.tsx`** subscribes directly to both stores so Header wishlist and cart badges stay synchronized across every page.

## 3. Data Layer Separation
Mock datasets live strictly in `src/data/` and types in `src/types/`, completely decoupled from UI rendering components:

- `src/types/{product,category,collection,cart,wishlist}.ts`
- `src/data/{categories,collections,products,testimonials,navigation,faqs,policies}.ts`
- `src/lib/product-utils.ts` (`getProductBadge`, `sortProducts`, `getDiscountPercent`)

In Phase 06, `src/services/product.service.ts` and TanStack Query hooks will replace direct `src/data/*` imports without rewriting page layouts or reusable components.

## 4. Phase 03 Scope Boundaries
- No live Supabase queries, auth sessions, orders, payment webhooks, or admin CRUD are called in Phase 03.
- Checkout button in `CartPage` opens an explicit informational dialog stating checkout opens in Phase 08 (no order placed, no payment charged).
- Contact form validates client-side with React Hook Form + Zod and displays a clear preview-only confirmation state.
- Sample ratings, coupons, reviews, and contact details are explicitly labeled as placeholders.
