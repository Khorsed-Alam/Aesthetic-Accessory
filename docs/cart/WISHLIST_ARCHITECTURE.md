# Wishlist Architecture — Aesthetic Accessory

## 1. Storage & Database Model
- Reuses existing `public.wishlists` (`uq_wishlists_user_name`, auto-provisioned as `'My Wishlist'` by `handle_new_user()`) and `public.wishlist_items` (`uq_wishlist_items_pair` prevents duplicates).
- Guest users store `{ productId, addedAt }[]` locally in `aa-wishlist-v1`.
- Authenticated users persist strictly in Supabase; `partialize` ensures private wishlist IDs are not written to `localStorage`.

## 2. Core Operations (`src/services/wishlist.service.ts`)
- `getWishlist(userId)` — Fetches or creates the customer's wishlist and returns ordered product IDs.
- `addToWishlist(userId, productId)` — Validates UUID and inserts idempotently (safely ignores `23505` duplicate violation).
- `removeFromWishlist(userId, productId)` — Deletes row scoped to the authenticated user's wishlist.
- `moveToCart(userId, productId, variantId?)` — Executes `addToCart()` **first** (subject to live stock trigger `trg_cart_items_validate_stock`); removes from wishlist **only after** cart insertion succeeds.
- `mergeGuestWishlist(userId, guestItems)` — Filters guest IDs to valid active products, deduplicates against existing server items, inserts missing rows, and returns authoritative server state.

## 3. UI Integration
- `WishlistButton.tsx` provides subtle scale animation and `disabled` state.
- `WishlistPage.tsx` displays live sync pill (`Guest Wishlist (Local)` / `Synced to Account` / `Syncing…`), live availability badges (`In Stock` / `<n> left` / `Out of Stock`), unavailable-item cleanup banner, and safe `Move to Bag` feedback.
