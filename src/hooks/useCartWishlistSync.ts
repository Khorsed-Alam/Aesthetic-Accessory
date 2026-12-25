import { useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCartStore, useWishlistStore } from '@/stores';

/**
 * Single auth-lifecycle synchronizer mounted once inside `AppProviders`.
 * Merges guest items into Supabase upon login, prevents duplicate syncs,
 * and clears private user state immediately on logout or account switch.
 */
export function useCartWishlistSync(): void {
  const { user, isLoading } = useAuth();
  const syncedUserIdRef = useRef<string | null>(null);
  const currentUserId = user?.id ?? null;

  useEffect(() => {
    if (isLoading) return;

    if (currentUserId && syncedUserIdRef.current !== currentUserId) {
      // Account switch safety: clear previous user's in-memory state first
      if (syncedUserIdRef.current !== null) {
        useCartStore.getState().resetOnLogout();
        useWishlistStore.getState().resetOnLogout();
      }
      syncedUserIdRef.current = currentUserId;
      void Promise.all([
        useCartStore.getState().syncOnLogin(currentUserId),
        useWishlistStore.getState().syncOnLogin(currentUserId),
      ]);
      return;
    }

    if (!currentUserId && syncedUserIdRef.current !== null) {
      syncedUserIdRef.current = null;
      useCartStore.getState().resetOnLogout();
      useWishlistStore.getState().resetOnLogout();
    }
  }, [currentUserId, isLoading]);
}
