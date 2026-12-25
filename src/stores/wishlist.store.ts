import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  addToWishlist as serverAddToWishlist,
  mapWishlistError,
  mergeGuestWishlist,
  moveToCart as serverMoveToCart,
  removeFromWishlist as serverRemoveFromWishlist,
} from '@/services/wishlist.service';
import { useCartStore } from '@/stores/cart.store';
import type { Product, WishlistItem } from '@/types';

interface WishlistState {
  items: WishlistItem[];
  mode: 'guest' | 'authenticated';
  userId: string | null;
  isSyncing: boolean;
  pendingIds: string[];
  lastError: string | null;

  toggleItem: (productId: string) => void;
  addItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  moveItemToCart: (product: Product) => Promise<boolean>;
  clearWishlist: () => void;
  dismissError: () => void;

  syncOnLogin: (userId: string) => Promise<void>;
  resetOnLogout: () => void;
}

/**
 * Unified Wishlist store supporting guest (`localStorage`) and
 * authenticated Supabase-synced modes with duplicate prevention,
 * optimistic updates, and clean rollback on failure.
 */
export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      mode: 'guest',
      userId: null,
      isSyncing: false,
      pendingIds: [],
      lastError: null,

      dismissError: () => set({ lastError: null }),

      toggleItem: (productId) => {
        if (get().pendingIds.includes(productId)) return;
        const exists = get().items.some((item) => item.productId === productId);
        if (exists) {
          get().removeItem(productId);
        } else {
          get().addItem(productId);
        }
      },

      addItem: (productId) => {
        if (get().items.some((item) => item.productId === productId)) return;
        if (get().pendingIds.includes(productId)) return;

        const prevItems = get().items;
        set({
          items: [{ productId, addedAt: new Date().toISOString() }, ...prevItems],
          lastError: null,
        });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set((s) => ({ pendingIds: [...s.pendingIds, productId] }));
          void serverAddToWishlist(userId, productId)
            .then((next) => {
              if (get().userId !== userId) return;
              set({ items: next, lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapWishlistError(err) });
            })
            .finally(() => {
              set((s) => ({ pendingIds: s.pendingIds.filter((id) => id !== productId) }));
            });
        }
      },

      removeItem: (productId) => {
        if (get().pendingIds.includes(productId)) return;
        const prevItems = get().items;
        set({
          items: prevItems.filter((item) => item.productId !== productId),
          lastError: null,
        });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set((s) => ({ pendingIds: [...s.pendingIds, productId] }));
          void serverRemoveFromWishlist(userId, productId)
            .then((next) => {
              if (get().userId !== userId) return;
              set({ items: next, lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapWishlistError(err) });
            })
            .finally(() => {
              set((s) => ({ pendingIds: s.pendingIds.filter((id) => id !== productId) }));
            });
        }
      },

      moveItemToCart: async (product) => {
        if (product.availability === 'out_of_stock') {
          set({ lastError: 'This product is currently out of stock.' });
          return false;
        }
        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set((s) => ({ pendingIds: [...s.pendingIds, product.id], lastError: null }));
          try {
            const firstVariant = product.variants.find((v) => v.inStock);
            const nextWishlist = await serverMoveToCart(userId, product.id, firstVariant?.id);
            if (get().userId === userId) {
              set({ items: nextWishlist });
              await useCartStore.getState().refreshServerCart();
            }
            return true;
          } catch (err) {
            if (get().userId === userId) {
              set({ lastError: mapWishlistError(err) });
            }
            return false;
          } finally {
            set((s) => ({ pendingIds: s.pendingIds.filter((id) => id !== product.id) }));
          }
        }

        // Guest mode: move cleanly between local stores
        useCartStore.getState().addItem(product);
        get().removeItem(product.id);
        return true;
      },

      clearWishlist: () => {
        const prevItems = get().items;
        set({ items: [], lastError: null });

        const { mode, userId } = get();
        if (mode === 'authenticated' && userId) {
          set({ isSyncing: true });
          void Promise.all(
            prevItems.map((item) => serverRemoveFromWishlist(userId, item.productId))
          )
            .then(() => {
              if (get().userId !== userId) return;
              set({ items: [], lastError: null });
            })
            .catch((err) => {
              if (get().userId !== userId) return;
              set({ items: prevItems, lastError: mapWishlistError(err) });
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
          const merged = await mergeGuestWishlist(userId, guestSnapshot);
          if (get().userId !== userId) return;
          set({ items: merged, mode: 'authenticated', userId, lastError: null });
          try {
            window.localStorage.removeItem('aa-wishlist-v1');
          } catch {
            // ignore storage errors
          }
        } catch (err) {
          if (get().userId !== userId) return;
          set({ mode: 'guest', userId: null, lastError: mapWishlistError(err) });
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
          pendingIds: [],
          lastError: null,
        });
      },
    }),
    {
      name: 'aa-wishlist-v1',
      version: 2,
      // Security: NEVER persist authenticated user wishlist IDs in shared browser localStorage.
      partialize: (state) => ({
        items: state.mode === 'guest' ? state.items : [],
      }),
    }
  )
);

export function selectWishlistCount(state: WishlistState): number {
  return state.items.length;
}
