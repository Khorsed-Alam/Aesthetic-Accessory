import { requireSupabase } from '@/lib/supabase';
import { addToCart, isUuid, mapCartError } from '@/services/cart.service';
import type { WishlistItem } from '@/types';

export function mapWishlistError(error: unknown): string {
  const msg =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message.toLowerCase()
      : '';
  if (msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'Please sign in again to manage your wishlist.';
  }
  if (msg.includes('jwt') || msg.includes('expired')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (msg.includes('network') || msg.includes('failed to fetch')) {
    return 'Unable to sync your wishlist right now. Please try again.';
  }
  return mapCartError(error);
}

export async function getOrCreateWishlistId(userId: string): Promise<string> {
  const client = requireSupabase();
  const { data: existing, error: selErr } = await client
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (selErr) throw selErr;
  if (existing?.id) return existing.id;

  const { data: inserted, error: insErr } = await client
    .from('wishlists')
    .insert({ user_id: userId, name: 'My Wishlist' })
    .select('id')
    .single();
  if (!insErr && inserted?.id) return inserted.id;

  if (insErr && 'code' in insErr && insErr.code === '23505') {
    const { data: retry, error: retryErr } = await client
      .from('wishlists')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)
      .single();
    if (retryErr) throw retryErr;
    return retry.id;
  }
  throw insErr;
}

export async function getWishlist(userId: string): Promise<WishlistItem[]> {
  const client = requireSupabase();
  const wishlistId = await getOrCreateWishlistId(userId);
  const { data, error } = await client
    .from('wishlist_items')
    .select('product_id, created_at')
    .eq('wishlist_id', wishlistId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    productId: row.product_id,
    addedAt: row.created_at,
  }));
}

export async function addToWishlist(userId: string, productId: string): Promise<WishlistItem[]> {
  if (!isUuid(productId)) {
    throw new Error('PRODUCT_UNAVAILABLE');
  }
  const client = requireSupabase();
  const wishlistId = await getOrCreateWishlistId(userId);
  const { error } = await client
    .from('wishlist_items')
    .insert({ wishlist_id: wishlistId, product_id: productId });

  // Ignore duplicate pair (`uq_wishlist_items_pair`) safely
  if (error && !('code' in error && error.code === '23505')) {
    throw error;
  }
  return getWishlist(userId);
}

export async function removeFromWishlist(
  userId: string,
  productId: string
): Promise<WishlistItem[]> {
  const client = requireSupabase();
  const wishlistId = await getOrCreateWishlistId(userId);
  const { error } = await client
    .from('wishlist_items')
    .delete()
    .eq('wishlist_id', wishlistId)
    .eq('product_id', productId);
  if (error) throw error;
  return getWishlist(userId);
}

export async function moveToCart(
  userId: string,
  productId: string,
  variantId?: string
): Promise<WishlistItem[]> {
  // Validate & insert into server cart FIRST — only remove from wishlist if cart add succeeded!
  await addToCart(userId, productId, variantId, 1);
  return removeFromWishlist(userId, productId);
}

export async function mergeGuestWishlist(
  userId: string,
  guestItems: WishlistItem[]
): Promise<WishlistItem[]> {
  if (guestItems.length === 0) {
    return getWishlist(userId);
  }
  const client = requireSupabase();
  const wishlistId = await getOrCreateWishlistId(userId);

  const validIds = Array.from(
    new Set(guestItems.map((i) => i.productId).filter((id) => isUuid(id)))
  );

  if (validIds.length > 0) {
    // Only merge products that actually exist and are active
    const { data: activeProducts } = await client
      .from('storefront_products')
      .select('id')
      .in('id', validIds)
      .eq('is_active', true);

    const existingIds = new Set(
      (
        await client.from('wishlist_items').select('product_id').eq('wishlist_id', wishlistId)
      ).data?.map((r) => r.product_id) ?? []
    );

    const toInsert = (activeProducts ?? [])
      .map((p) => p.id)
      .filter((id): id is string => Boolean(id && !existingIds.has(id)))
      .map((product_id) => ({ wishlist_id: wishlistId, product_id }));

    if (toInsert.length > 0) {
      await client.from('wishlist_items').insert(toInsert);
    }
  }

  return getWishlist(userId);
}
