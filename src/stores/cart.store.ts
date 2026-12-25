import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  addToCart as serverAddToCart,
  buildCartKey,
  clearCart as serverClearCart,
  getCart as serverGetCart,
  mapCartError,
  mergeGuestCart,
  removeCartItem as serverRemoveCartItem,
  updateCartItem as serverUpdateCartItem,
} from '@/services/cart.service';
import type { CartItem, Product, ProductVariant } from '@/types';

interface CartState {
  items: CartItem[];
  mode: 'guest' | 'authenticated';
  userId: string | null;
  isSyncing: boolean;
  pendingKeys: string[];
  lastError: string | null;
  warnings: string[];

  addItem: (product: Product, options?: { quantity?: number; variant?: ProductVariant }) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  dismissError: () => void;
  dismissWarnings: () => void;

  syncOnLogin: (userId: string) => Promise<void>;
  refreshServerCart: () => Promise<void>;
  resetOnLogout: () => void;
}

export function buildCartItemKey(productId: string, variantId?: string): string {
  return buildCartKey(productId, variantId);
}

/**
 * Unified Shopping Cart store supporting guest (`localStorage`) and
 * authenticated Supabase-synced modes with optimistic UI, rollback on failure,
 * concurrent-request guards, and safe guest-to-user merging.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      mode: 'guest',
      userId: null,
      isSyncing: false,
      pendingKeys: [],
      lastError: null,
      warnings: [],

      dismissError: () => set({ lastError: null }),
      dismissWarnings: () => set({ warnings: [] }),

      addItem: (product, options) => {
        if (product.availability === 'out_of_stock') {
          set({ lastError: 'This product is currently out of stock.' });
          return;
        }
        const quantity = Math.max(1, Math.min(99, Math.round(options?.quantity ?? 1)));
        const variant = options?.variant ?? product.variants.find((v) => v.inStock);
        const key = buildCartKey(product.id, variant?.id);
        const unitPrice = product.price + (variant?.priceAdjustment ?? 0);
        const prevItems = get().items;

        if (get().pendingKeys.includes(key)) return;

        // Optimistic UI update
        const existing = prevItems.find((item) => item.key === key);
        const nextItems = existing
          ? prevItems.map((item) =>
              item.key === key
                ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
                : item
            )
          : [
              ...prevItems,
              {
                key,
                productId: product.id,
                slug: product.slug,
                name: product.name,
                imageUrl: product.images[0]?.url ?? '',
                categoryLabel: product.categoryLabel,
                variantId: variant?.id,
                variantLabel: variant?.name,
                selectedColor: variant?.color,
                selectedSize: variant?.size,
                unitPrice,
                compareAtPrice: product.compareAtPrice
                  ? product.compareAtPrice + (variant?.priceAdjustment ?? 0)
                  : null,
                availability: product.availability,
                quantity,
              } satisfies CartItem,
            ];

        set({ items: nextItems, lastError: null });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set((s) => ({ pendingKeys: [...s.pendingKeys, key] }));
          void serverAddToCart(userId, product.id, variant?.id, quantity)
            .then((result) => {
              if (get().userId !== userId) return;
              set({ items: result.items, warnings: result.warnings, lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapCartError(err) });
            })
            .finally(() => {
              set((s) => ({ pendingKeys: s.pendingKeys.filter((k) => k !== key) }));
            });
        }
      },

      updateQuantity: (key, quantity) => {
        const clamped = Math.max(1, Math.min(99, Math.round(quantity)));
        const prevItems = get().items;
        const target = prevItems.find((item) => item.key === key);
        if (!target || get().pendingKeys.includes(key)) return;

        if (
          typeof target.availableQuantity === 'number' &&
          target.availableQuantity > 0 &&
          clamped > target.availableQuantity
        ) {
          set({ lastError: `Only ${target.availableQuantity} available in stock right now.` });
          return;
        }

        set({
          items: prevItems.map((item) =>
            item.key === key ? { ...item, quantity: clamped } : item
          ),
          lastError: null,
        });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId && target.serverId) {
          set((s) => ({ pendingKeys: [...s.pendingKeys, key] }));
          void serverUpdateCartItem(userId, target.serverId, clamped)
            .then((result) => {
              if (get().userId !== userId) return;
              set({ items: result.items, warnings: result.warnings, lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapCartError(err) });
            })
            .finally(() => {
              set((s) => ({ pendingKeys: s.pendingKeys.filter((k) => k !== key) }));
            });
        }
      },

      removeItem: (key) => {
        const prevItems = get().items;
        const target = prevItems.find((item) => item.key === key);
        if (!target || get().pendingKeys.includes(key)) return;

        set({ items: prevItems.filter((item) => item.key !== key), lastError: null });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId && target.serverId) {
          set((s) => ({ pendingKeys: [...s.pendingKeys, key] }));
          void serverRemoveCartItem(userId, target.serverId)
            .then((result) => {
              if (get().userId !== userId) return;
              set({ items: result.items, warnings: result.warnings, lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapCartError(err) });
            })
            .finally(() => {
              set((s) => ({ pendingKeys: s.pendingKeys.filter((k) => k !== key) }));
            });
        }
      },

      clearCart: () => {
        const prevItems = get().items;
        set({ items: [], lastError: null, warnings: [] });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set({ isSyncing: true });
          void serverClearCart(userId)
            .then(() => {
              if (get().userId !== userId) return;
              set({ items: [], warnings: [], lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapCartError(err) });
            })
            .finally(() => {
              set({ isSyncing: false });
            });
        }
      },

      syncOnLogin: async (userId) => {
        const guestSnapshot = get().mode === 'guest' ? get().items : [];
        set({ isSyncing: true, lastError: null, mode: 'authenticated', userId });
        try {
          const { result, warnings } = await mergeGuestCart(userId, guestSnapshot);
          if (get().userId !== userId) return;
          set({
            items: result.items,
            warnings,
            lastError: null,
            mode: 'authenticated',
            userId,
          });
          // Only clear persisted guest items after successful server merge
          try {
            window.localStorage.removeItem('aa-cart-v1');
          } catch {
            // ignore storage errors
          }
        } catch (err) {
          if (get().userId !== userId) return;
          // Preserve guest items safely in memory on merge failure
          set({
            mode: 'guest',
            userId: null,
            lastError: mapCartError(err),
          });
        } finally {
          set({ isSyncing: false });
        }
      },

      refreshServerCart: async () => {
        const { mode, userId, isSyncing } = get();
        if (mode !== 'authenticated' || !userId || isSyncing) return;
        set({ isSyncing: true });
        try {
          const result = await serverGetCart(userId);
          if (get().userId !== userId) return;
          set({ items: result.items, warnings: result.warnings, lastError: null });
        } catch (err) {
          if (get().userId !== userId) return;
          set({ lastError: mapCartError(err) });
        } finally {
          set({ isSyncing: false });
        }
      },

      resetOnLogout: () => {
        set({
          items: [],
          mode: 'guest',
          userId: null,
          isSyncing: false,
          pendingKeys: [],
          lastError: null,
          warnings: [],
        });
      },
    }),
    {
      name: 'aa-cart-v1',
      version: 2,
      // Security: NEVER persist authenticated user cart items in shared browser localStorage.
      partialize: (state) => ({
        items: state.mode === 'guest' ? state.items : [],
      }),
    }
  )
);

export function selectCartCount(state: CartState): number {
  return state.items.reduce((sum, item) => (item.isUnavailable ? sum : sum + item.quantity), 0);
}

export function selectCartSubtotal(state: CartState): number {
  return state.items.reduce(
    (sum, item) =>
      item.isUnavailable || item.availability === 'out_of_stock'
        ? sum
        : sum + item.unitPrice * item.quantity,
    0
  );
}

export function selectCartSavings(state: CartState): number {
  return state.items.reduce((sum, item) => {
    if (
      !item.isUnavailable &&
      item.availability !== 'out_of_stock' &&
      typeof item.compareAtPrice === 'number' &&
      item.compareAtPrice > item.unitPrice
    ) {
      return sum + (item.compareAtPrice - item.unitPrice) * item.quantity;
    }
    return sum;
  }, 0);
}
