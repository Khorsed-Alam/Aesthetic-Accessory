import { requireSupabase, supabase } from '@/lib/supabase';
import type { CartItem, CartTotals, CartValidationResult, ShippingZoneInfo } from '@/types';
import type { Tables } from '@/types/database.types';
import type { ProductAvailability } from '@/types/product';

type CartItemRow = Tables<'cart_items'>;
type ProductVariantRow = Tables<'product_variants'>;
type InventoryRow = Tables<'inventory'>;
type ProductImageRow = Tables<'product_images'>;
type CategoryRow = Tables<'categories'>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export function buildCartKey(productId: string, variantId?: string | null): string {
  return variantId ? `${productId}::${variantId}` : productId;
}

export function computeCartTotals(items: CartItem[]): CartTotals {
  let subtotal = 0;
  let discountSavings = 0;
  let itemCount = 0;
  let unavailableCount = 0;

  for (const item of items) {
    if (item.isUnavailable || item.availability === 'out_of_stock') {
      unavailableCount += 1;
      continue;
    }
    subtotal += item.unitPrice * item.quantity;
    itemCount += item.quantity;
    if (typeof item.compareAtPrice === 'number' && item.compareAtPrice > item.unitPrice) {
      discountSavings += (item.compareAtPrice - item.unitPrice) * item.quantity;
    }
  }

  return { subtotal, discountSavings, itemCount, unavailableCount };
}

export function mapCartError(error: unknown): string {
  const msg =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : '';
  const lower = msg.toLowerCase();

  const stockMatch = msg.match(/INSUFFICIENT_STOCK:(\d+)/);
  if (stockMatch) {
    const avail = Number(stockMatch[1]);
    return avail <= 0
      ? 'This item is currently out of stock.'
      : `Only ${avail} available in stock right now.`;
  }
  if (msg.includes('OUT_OF_STOCK')) {
    return 'This item is currently out of stock.';
  }
  if (msg.includes('PRODUCT_UNAVAILABLE') || msg.includes('VARIANT_UNAVAILABLE')) {
    return 'This product or option is no longer available.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Please sign in again to update your saved shopping bag.';
  }
  if (lower.includes('jwt') || lower.includes('expired') || lower.includes('not authenticated')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Connection issue while syncing your bag. Please try again.';
  }
  return 'Could not update your shopping bag right now. Please try again.';
}

export async function fetchShippingZones(): Promise<ShippingZoneInfo[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('shipping_zones')
    .select('id, zone_name, districts, delivery_fee, free_shipping_threshold, estimated_days')
    .eq('is_active', true)
    .order('delivery_fee', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((z) => ({
    id: z.id,
    zoneName: z.zone_name,
    districts: z.districts ?? [],
    deliveryFee: Number(z.delivery_fee),
    freeShippingThreshold:
      z.free_shipping_threshold !== null ? Number(z.free_shipping_threshold) : null,
    estimatedDays: z.estimated_days,
  }));
}

export async function getOrCreateCartId(userId: string): Promise<string> {
  const client = requireSupabase();
  const { data: existing, error: selErr } = await client
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  if (selErr) throw selErr;
  if (existing?.id) return existing.id;

  const { data: inserted, error: insErr } = await client
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();
  if (!insErr && inserted?.id) return inserted.id;

  // Handle race where two tabs created the cart simultaneously (unique `uq_carts_user_id`)
  if (insErr && 'code' in insErr && insErr.code === '23505') {
    const { data: retry, error: retryErr } = await client
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .single();
    if (retryErr) throw retryErr;
    return retry.id;
  }
  throw insErr;
}

async function hydrateServerCartRows(
  rows: CartItemRow[],
  previousPrices?: Map<string, number>
): Promise<{ items: CartItem[]; warnings: string[] }> {
  if (rows.length === 0) return { items: [], warnings: [] };

  const client = requireSupabase();
  const productIds = Array.from(new Set(rows.map((r) => r.product_id)));

  const [productsRes, variantsRes, inventoryRes, imagesRes, categoriesRes] = await Promise.all([
    client
      .from('storefront_products')
      .select('id, name, slug, price, compare_at_price, thumbnail_url, category_id, is_active')
      .in('id', productIds),
    client.from('product_variants').select('*').in('product_id', productIds),
    client.from('inventory').select('*').in('product_id', productIds),
    client
      .from('product_images')
      .select('*')
      .in('product_id', productIds)
      .order('is_primary', { ascending: false })
      .order('sort_order', { ascending: true }),
    client.from('categories').select('*').eq('is_active', true),
  ]);

  if (productsRes.error) throw productsRes.error;

  const productMap = new Map(
    (productsRes.data ?? [])
      .filter((p): p is typeof p & { id: string } => Boolean(p.id))
      .map((p) => [p.id, p])
  );
  const variantMap = new Map<string, ProductVariantRow>(
    (variantsRes.data ?? []).map((v) => [v.id, v])
  );
  const categoryMap = new Map<string, CategoryRow>(
    (categoriesRes.data ?? []).map((c) => [c.id, c])
  );
  const primaryImgByProduct = new Map<string, ProductImageRow>();
  for (const img of imagesRes.data ?? []) {
    if (!primaryImgByProduct.has(img.product_id)) {
      primaryImgByProduct.set(img.product_id, img);
    }
  }
  const inventoryRows: InventoryRow[] = inventoryRes.data ?? [];

  const warnings: string[] = [];
  const items: CartItem[] = rows.map((row) => {
    const prod = productMap.get(row.product_id);
    const variant = row.variant_id ? variantMap.get(row.variant_id) : undefined;
    const key = buildCartKey(row.product_id, row.variant_id);

    const inv = inventoryRows.find((i) =>
      row.variant_id
        ? i.product_id === row.product_id && i.variant_id === row.variant_id
        : i.product_id === row.product_id && i.variant_id === null
    );
    const avail = inv?.available_quantity ?? 0;
    const threshold = inv?.low_stock_threshold ?? 5;

    const isUnavailable =
      !prod ||
      !prod.is_active ||
      (Boolean(row.variant_id) &&
        (!variant || !variant.is_active || variant.product_id !== prod.id));

    const availability: ProductAvailability =
      isUnavailable || avail <= 0 ? 'out_of_stock' : avail <= threshold ? 'low_stock' : 'in_stock';

    const priceAdj = variant ? Number(variant.price_adjustment ?? 0) : 0;
    const liveUnitPrice = prod ? Number(prod.price ?? 0) + priceAdj : 0;
    const liveCompareAt =
      prod && prod.compare_at_price !== null ? Number(prod.compare_at_price) + priceAdj : null;

    const prevPrice = previousPrices?.get(key);
    const priceChanged =
      !isUnavailable && typeof prevPrice === 'number' && Math.abs(prevPrice - liveUnitPrice) > 0.01;

    if (isUnavailable) {
      warnings.push(`“${prod?.name ?? 'An item'}” is no longer available and won't be charged.`);
    } else if (avail <= 0) {
      warnings.push(`“${prod.name}” is currently out of stock.`);
    } else if (priceChanged) {
      warnings.push(`Price updated for “${prod.name}” to match our live catalog.`);
    }

    const cat = prod?.category_id ? categoryMap.get(prod.category_id) : undefined;
    const imageUrl =
      primaryImgByProduct.get(row.product_id)?.image_url ?? prod?.thumbnail_url ?? '';

    return {
      key,
      serverId: row.id,
      productId: row.product_id,
      slug: prod?.slug ?? '',
      name: prod?.name ?? 'Unavailable Product',
      imageUrl,
      categoryLabel: cat?.name ?? 'Accessories',
      variantId: row.variant_id ?? undefined,
      variantLabel: variant?.variant_name ?? undefined,
      selectedColor: variant?.color ?? undefined,
      selectedSize: variant?.size ?? undefined,
      unitPrice: liveUnitPrice,
      compareAtPrice: liveCompareAt,
      availability,
      quantity: row.quantity,
      availableQuantity: isUnavailable ? 0 : avail,
      isUnavailable,
      priceChanged,
      previousUnitPrice: priceChanged ? prevPrice : undefined,
    };
  });

  return { items, warnings };
}

export async function getCart(userId: string): Promise<CartValidationResult> {
  const client = requireSupabase();
  const cartId = await getOrCreateCartId(userId);
  const { data: rows, error } = await client
    .from('cart_items')
    .select('*')
    .eq('cart_id', cartId)
    .order('created_at', { ascending: true });
  if (error) throw error;

  const { items, warnings } = await hydrateServerCartRows(rows ?? []);
  const totals = computeCartTotals(items);
  return {
    items,
    totals,
    warnings,
    hasBlockingIssues: items.some((i) => i.isUnavailable || i.availability === 'out_of_stock'),
  };
}

export async function addToCart(
  userId: string,
  productId: string,
  variantId: string | undefined,
  quantity: number
): Promise<CartValidationResult> {
  if (!isUuid(productId)) {
    throw new Error('PRODUCT_UNAVAILABLE');
  }
  const client = requireSupabase();
  const cartId = await getOrCreateCartId(userId);
  const normalizedQty = Math.max(1, Math.min(99, Math.round(quantity)));

  let existingQuery = client
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cartId)
    .eq('product_id', productId);

  existingQuery = variantId
    ? existingQuery.eq('variant_id', variantId)
    : existingQuery.is('variant_id', null);

  const { data: existing, error: selErr } = await existingQuery.maybeSingle();
  if (selErr) throw selErr;

  if (existing) {
    const nextQty = Math.min(99, existing.quantity + normalizedQty);
    const { error: updErr } = await client
      .from('cart_items')
      .update({ quantity: nextQty })
      .eq('id', existing.id);
    if (updErr) throw updErr;
  } else {
    const { error: insErr } = await client.from('cart_items').insert({
      cart_id: cartId,
      product_id: productId,
      variant_id: variantId ?? null,
      quantity: normalizedQty,
    });
    if (insErr) throw insErr;
  }

  return getCart(userId);
}

export async function updateCartItem(
  _userId: string,
  cartItemId: string,
  quantity: number
): Promise<CartValidationResult> {
  const client = requireSupabase();
  const normalizedQty = Math.max(1, Math.min(99, Math.round(quantity)));
  const { error } = await client
    .from('cart_items')
    .update({ quantity: normalizedQty })
    .eq('id', cartItemId);
  if (error) throw error;
  return getCart(_userId);
}

export async function removeCartItem(
  userId: string,
  cartItemId: string
): Promise<CartValidationResult> {
  const client = requireSupabase();
  const { error } = await client.from('cart_items').delete().eq('id', cartItemId);
  if (error) throw error;
  return getCart(userId);
}

export async function clearCart(userId: string): Promise<CartValidationResult> {
  const client = requireSupabase();
  const cartId = await getOrCreateCartId(userId);
  const { error } = await client.from('cart_items').delete().eq('cart_id', cartId);
  if (error) throw error;
  return {
    items: [],
    totals: { subtotal: 0, discountSavings: 0, itemCount: 0, unavailableCount: 0 },
    warnings: [],
    hasBlockingIssues: false,
  };
}

/**
 * Safely merges guest `localStorage` cart items into the signed-in user's server cart.
 * Caps merged quantities to live DB stock and collects human-friendly conflict warnings.
 */
export async function mergeGuestCart(
  userId: string,
  guestItems: CartItem[]
): Promise<{ result: CartValidationResult; warnings: string[] }> {
  const client = requireSupabase();
  const warnings: string[] = [];

  if (guestItems.length === 0) {
    const current = await getCart(userId);
    return { result: current, warnings: current.warnings };
  }

  const cartId = await getOrCreateCartId(userId);
  const prevPrices = new Map<string, number>();

  for (const guestItem of guestItems) {
    if (!isUuid(guestItem.productId)) {
      warnings.push(`Skipped outdated item “${guestItem.name}” from guest session.`);
      continue;
    }
    const key = buildCartKey(guestItem.productId, guestItem.variantId);
    prevPrices.set(key, guestItem.unitPrice);

    // Check live stock directly before merging to cap cleanly
    const invQuery = guestItem.variantId
      ? client
          .from('inventory')
          .select('available_quantity')
          .eq('product_id', guestItem.productId)
          .eq('variant_id', guestItem.variantId)
          .maybeSingle()
      : client
          .from('inventory')
          .select('available_quantity')
          .eq('product_id', guestItem.productId)
          .is('variant_id', null)
          .maybeSingle();

    const { data: inv } = await invQuery;
    const avail = inv?.available_quantity ?? 0;

    if (avail <= 0) {
      warnings.push(`“${guestItem.name}” is out of stock and could not be added to your bag.`);
      continue;
    }

    let existingQuery = client
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('product_id', guestItem.productId);
    existingQuery = guestItem.variantId
      ? existingQuery.eq('variant_id', guestItem.variantId)
      : existingQuery.is('variant_id', null);

    const { data: existing } = await existingQuery.maybeSingle();
    const desiredQty = (existing?.quantity ?? 0) + Math.max(1, guestItem.quantity);
    const cappedQty = Math.min(99, Math.min(avail, desiredQty));

    if (desiredQty > avail) {
      warnings.push(
        `Adjusted quantity for “${guestItem.name}” to ${avail} (maximum available stock).`
      );
    }

    try {
      if (existing) {
        await client.from('cart_items').update({ quantity: cappedQty }).eq('id', existing.id);
      } else {
        await client.from('cart_items').insert({
          cart_id: cartId,
          product_id: guestItem.productId,
          variant_id: guestItem.variantId ?? null,
          quantity: cappedQty,
        });
      }
    } catch {
      warnings.push(`“${guestItem.name}” is no longer available and was skipped.`);
    }
  }

  const { data: rows, error } = await client
    .from('cart_items')
    .select('*')
    .eq('cart_id', cartId)
    .order('created_at', { ascending: true });
  if (error) throw error;

  const hydrated = await hydrateServerCartRows(rows ?? [], prevPrices);
  const allWarnings = [...warnings, ...hydrated.warnings];
  return {
    result: {
      items: hydrated.items,
      totals: computeCartTotals(hydrated.items),
      warnings: allWarnings,
      hasBlockingIssues: hydrated.items.some(
        (i) => i.isUnavailable || i.availability === 'out_of_stock'
      ),
    },
    warnings: allWarnings,
  };
}

export async function validateCart(userId: string): Promise<CartValidationResult> {
  return getCart(userId);
}
