# Cart & Wishlist Guest-to-User Sync Flow

```mermaid
flowchart TD
  A["Visitor shops as Guest"] --> B["Items saved in Zustand + localStorage (aa-cart-v1 / aa-wishlist-v1)"]
  B --> C["Customer signs in (AuthContext)"]
  C --> D["useCartWishlistSync (AppProviders)"]
  D --> E["mergeGuestCart(userId, guestItems)"]
  D --> F["mergeGuestWishlist(userId, guestItems)"]
  E --> G["Check live inventory + active status, cap qty, collect warnings"]
  G --> H["Upsert into Supabase cart_items (trigger validates stock)"]
  H --> I["Hydrate authoritative prices & stock from storefront_products"]
  I --> J["Clear guest localStorage mirror (aa-cart-v1)"]
  F --> K["Deduplicate active UUIDs into Supabase wishlist_items"]
  K --> L["Clear guest localStorage mirror (aa-wishlist-v1)"]
  J --> M["Customer signs out / switches account"]
  L --> M
  M --> N["resetOnLogout() clears in-memory items & returns to isolated guest mode"]
```

## Key Safeguards
1. **Single lifecycle listener:** `useCartWishlistSync()` mounts once inside `AppProviders` (`StoreSyncBridge`) and tracks `syncedUserIdRef` to prevent duplicate merges.
2. **Safe partial failure:** Guest `localStorage` is cleared **only after** server merge resolves successfully.
3. **Quantity conflict resolution:** Merged quantity = `min(99, min(available_quantity, serverQty + guestQty))`; user receives an explicit warning notice if a quantity was capped or an item was unavailable/out-of-stock.
4. **Logout / Account Switch:** `resetOnLogout()` clears in-memory items, warnings, errors, and `pendingKeys` immediately — preventing leakage to the next user on the same browser.
