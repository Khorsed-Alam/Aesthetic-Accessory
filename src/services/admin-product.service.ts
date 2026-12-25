import { requireSupabase, supabase } from '@/lib/supabase';
import {
  mapBundleToLiveProduct,
  orderCategoriesTree,
  SAFE_PRODUCT_COLUMNS,
  type BrandRow,
  type CategoryRow,
  type InventoryRow,
  type LiveProduct,
  type ProductImageRow,
  type ProductTagRow,
  type ProductVariantRow,
  type RawProductBundle,
} from '@/services/catalog.mapper';
import type { ProductFormValues, VariantFormValues } from '@/schemas/product.schema';

const PRODUCT_IMAGES_BUCKET = 'product-images';
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches live Storage bucket config)
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export interface AdminProductKpis {
  total: number;
  active: number;
  draft: number;
  outOfStock: number;
  lowStock: number;
}

export interface AdminProductQueryParams {
  search?: string;
  categoryId?: string;
  status?: 'all' | 'active' | 'draft';
  stock?: 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
  sortBy?: 'newest' | 'name-asc' | 'price-asc' | 'price-desc';
  page?: number;
  pageSize?: number;
}

export interface AdminPaginatedProducts {
  items: LiveProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function mapAdminCatalogError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  const msg =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message.toLowerCase()
      : '';

  if (code === '23505') {
    if (msg.includes('slug')) {
      return 'A product with this slug already exists. Choose a unique URL slug.';
    }
    if (msg.includes('sku')) {
      return 'This SKU is already in use. Enter a unique SKU code.';
    }
    return 'A duplicate value was rejected. Please ensure slug and SKU are unique.';
  }
  if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'You do not have permission to perform this action. Staff or admin access is required.';
  }
  if (msg.includes('chk_inventory_reserved_lte_stock')) {
    return 'Stock quantity cannot be lower than the currently reserved order quantity.';
  }
  if (msg.includes('products_price_check')) {
    return 'Selling price must be 0 or greater.';
  }
  if (msg.includes('mime') || msg.includes('file type')) {
    return 'Unsupported image format. Upload JPG, PNG, WebP, or AVIF files only.';
  }
  if (msg.includes('exceeded') || msg.includes('size')) {
    return 'Image file exceeds the 5 MB upload limit.';
  }
  return 'Could not save your changes right now. Please double-check your inputs and try again.';
}

/**
 * Checks against PostgreSQL `public.is_admin_or_staff()` (SECURITY DEFINER).
 * Note: UI guards are UX only — all writes remain strictly enforced by RLS.
 */
export async function checkIsStaff(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('is_admin_or_staff');
  if (error) return false;
  return Boolean(data);
}

export async function fetchAdminCategories(): Promise<CategoryRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return orderCategoriesTree(data ?? []);
}

export async function fetchAdminBrands(): Promise<BrandRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('brands')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

async function hydrateAdminRows(
  rows: Array<{
    id: string;
    category_id: string | null;
    brand_id: string | null;
    name: string;
    slug: string;
    sku: string;
    short_description: string | null;
    description: string | null;
    price: number;
    compare_at_price: number | null;
    thumbnail_url: string | null;
    is_featured: boolean;
    is_best_seller: boolean;
    is_new_arrival: boolean;
    is_active: boolean;
    meta_title: string | null;
    meta_description: string | null;
    created_at: string;
    updated_at: string;
  }>
): Promise<LiveProduct[]> {
  if (rows.length === 0) return [];
  const client = requireSupabase();
  const productIds = rows.map((r) => r.id);

  const [imagesRes, variantsRes, inventoryRes, tagAssignRes, categories, brands] =
    await Promise.all([
      client
        .from('product_images')
        .select('*')
        .in('product_id', productIds)
        .order('sort_order', { ascending: true }),
      client
        .from('product_variants')
        .select('*')
        .in('product_id', productIds)
        .order('created_at', { ascending: true }),
      client.from('inventory').select('*').in('product_id', productIds),
      client
        .from('product_tag_assignments')
        .select('product_id, product_tags(*)')
        .in('product_id', productIds),
      fetchAdminCategories(),
      fetchAdminBrands(),
    ]);

  const imagesByProduct = new Map<string, ProductImageRow[]>();
  for (const img of imagesRes.data ?? []) {
    const arr = imagesByProduct.get(img.product_id) ?? [];
    arr.push(img);
    imagesByProduct.set(img.product_id, arr);
  }
  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const v of variantsRes.data ?? []) {
    const arr = variantsByProduct.get(v.product_id) ?? [];
    arr.push(v);
    variantsByProduct.set(v.product_id, arr);
  }
  const invByProduct = new Map<string, InventoryRow[]>();
  for (const inv of inventoryRes.data ?? []) {
    const arr = invByProduct.get(inv.product_id) ?? [];
    arr.push(inv);
    invByProduct.set(inv.product_id, arr);
  }
  const tagsByProduct = new Map<string, ProductTagRow[]>();
  for (const row of tagAssignRes.data ?? []) {
    const tag = row.product_tags;
    if (tag && !Array.isArray(tag)) {
      const arr = tagsByProduct.get(row.product_id) ?? [];
      arr.push(tag);
      tagsByProduct.set(row.product_id, arr);
    }
  }

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const brandById = new Map(brands.map((b) => [b.id, b]));

  return rows.map((row) => {
    const category = row.category_id ? (categoryById.get(row.category_id) ?? null) : null;
    const parentCategory = category?.parent_id
      ? (categoryById.get(category.parent_id) ?? null)
      : null;
    const brand = row.brand_id ? (brandById.get(row.brand_id) ?? null) : null;

    const bundle: RawProductBundle = {
      ...row,
      price: Number(row.price),
      compare_at_price: row.compare_at_price !== null ? Number(row.compare_at_price) : null,
      category,
      parentCategory,
      brand,
      images: imagesByProduct.get(row.id) ?? [],
      variants: variantsByProduct.get(row.id) ?? [],
      inventory: invByProduct.get(row.id) ?? [],
      tags: tagsByProduct.get(row.id) ?? [],
      reviewsSummary: null,
    };
    return mapBundleToLiveProduct(bundle);
  });
}

export async function fetchAdminProductKpis(): Promise<AdminProductKpis> {
  const client = requireSupabase();
  const [totalRes, activeRes, draftRes, invRes] = await Promise.all([
    client.from('products').select('id', { count: 'exact', head: true }),
    client.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    client.from('products').select('id', { count: 'exact', head: true }).eq('is_active', false),
    client
      .from('inventory')
      .select('product_id, variant_id, available_quantity, low_stock_threshold')
      .is('variant_id', null),
  ]);

  if (totalRes.error) throw totalRes.error;
  if (activeRes.error) throw activeRes.error;
  if (draftRes.error) throw draftRes.error;
  if (invRes.error) throw invRes.error;

  let outOfStock = 0;
  let lowStock = 0;
  for (const row of invRes.data ?? []) {
    const qty = row.available_quantity ?? 0;
    if (qty <= 0) outOfStock += 1;
    else if (qty <= row.low_stock_threshold) lowStock += 1;
  }

  return {
    total: totalRes.count ?? 0,
    active: activeRes.count ?? 0,
    draft: draftRes.count ?? 0,
    outOfStock,
    lowStock,
  };
}

export async function fetchAdminProducts(
  params: AdminProductQueryParams = {}
): Promise<AdminPaginatedProducts> {
  const client = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client.from('products').select(SAFE_PRODUCT_COLUMNS, { count: 'exact' });

  if (params.status === 'active') query = query.eq('is_active', true);
  if (params.status === 'draft') query = query.eq('is_active', false);
  if (params.categoryId) query = query.eq('category_id', params.categoryId);

  const term = params.search?.replace(/[,()%_*\\]/g, ' ').trim() ?? '';
  if (term) {
    query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%,slug.ilike.%${term}%`);
  }

  switch (params.sortBy) {
    case 'name-asc':
      query = query.order('name', { ascending: true });
      break;
    case 'price-asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price-desc':
      query = query.order('price', { ascending: false });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  let items = await hydrateAdminRows(data ?? []);
  if (params.stock && params.stock !== 'all') {
    items = items.filter((p) => p.availability === params.stock);
  }

  const total = params.stock && params.stock !== 'all' ? items.length : (count ?? items.length);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchAdminProductById(productId: string): Promise<LiveProduct | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .select(SAFE_PRODUCT_COLUMNS)
    .eq('id', productId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const hydrated = await hydrateAdminRows([data]);
  return hydrated[0] ?? null;
}

async function upsertBaseInventory(
  productId: string,
  stockQuantity: number,
  lowStockThreshold: number
): Promise<void> {
  const client = requireSupabase();
  const { data: existing, error: findErr } = await client
    .from('inventory')
    .select('id, reserved_quantity')
    .eq('product_id', productId)
    .is('variant_id', null)
    .maybeSingle();
  if (findErr) throw findErr;

  if (existing) {
    const { error } = await client
      .from('inventory')
      .update({
        stock_quantity: stockQuantity,
        low_stock_threshold: lowStockThreshold,
      })
      .eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await client.from('inventory').insert({
      product_id: productId,
      variant_id: null,
      stock_quantity: stockQuantity,
      reserved_quantity: 0,
      low_stock_threshold: lowStockThreshold,
    });
    if (error) throw error;
  }
}

export async function createAdminProduct(
  values: ProductFormValues,
  publishOverride?: boolean
): Promise<string> {
  const client = requireSupabase();
  const payload = {
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    sku: values.sku.trim(),
    short_description: values.shortDescription.trim() || null,
    description: values.description.trim() || null,
    category_id: values.categoryId || null,
    brand_id: values.brandId || null,
    price: Number(values.price),
    compare_at_price: values.compareAtPrice ? Number(values.compareAtPrice) : null,
    ...(values.costPrice ? { cost_price: Number(values.costPrice) } : {}),
    is_active: publishOverride ?? values.isActive,
    is_featured: values.isFeatured,
    is_best_seller: values.isBestSeller,
    is_new_arrival: values.isNewArrival,
    meta_title: values.metaTitle.trim() || null,
    meta_description: values.metaDescription.trim() || null,
  };

  const { data, error } = await client.from('products').insert(payload).select('id').single();
  if (error) throw error;

  await upsertBaseInventory(
    data.id,
    Number(values.stockQuantity),
    Number(values.lowStockThreshold)
  );
  return data.id;
}

export async function updateAdminProduct(
  productId: string,
  values: ProductFormValues,
  publishOverride?: boolean
): Promise<void> {
  const client = requireSupabase();
  const payload = {
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    sku: values.sku.trim(),
    short_description: values.shortDescription.trim() || null,
    description: values.description.trim() || null,
    category_id: values.categoryId || null,
    brand_id: values.brandId || null,
    price: Number(values.price),
    compare_at_price: values.compareAtPrice ? Number(values.compareAtPrice) : null,
    ...(values.costPrice ? { cost_price: Number(values.costPrice) } : {}),
    is_active: publishOverride ?? values.isActive,
    is_featured: values.isFeatured,
    is_best_seller: values.isBestSeller,
    is_new_arrival: values.isNewArrival,
    meta_title: values.metaTitle.trim() || null,
    meta_description: values.metaDescription.trim() || null,
  };

  const { error } = await client.from('products').update(payload).eq('id', productId);
  if (error) throw error;

  await upsertBaseInventory(
    productId,
    Number(values.stockQuantity),
    Number(values.lowStockThreshold)
  );
}

export async function toggleAdminProductStatus(
  productId: string,
  isActive: boolean
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('products')
    .update({ is_active: isActive })
    .eq('id', productId);
  if (error) throw error;
}

export async function deleteAdminProduct(product: LiveProduct): Promise<void> {
  const client = requireSupabase();
  const storagePaths = product.rawImages
    .map((img) => img.storage_path)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    await client.storage.from(PRODUCT_IMAGES_BUCKET).remove(storagePaths);
  }

  const { error } = await client.from('products').delete().eq('id', product.id);
  if (error) throw error;
}

export function validateProductImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported format. Please upload JPG, PNG, WebP, or AVIF images.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image exceeds the 5 MB limit.';
  }
  return null;
}

export async function uploadProductImage(
  productId: string,
  file: File,
  altText: string,
  makePrimary: boolean,
  sortOrder: number
): Promise<ProductImageRow> {
  const validationError = validateProductImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const client = requireSupabase();
  const safeExt =
    file.name
      .split('.')
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeBase = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);
  const storagePath = `products/${productId}/${Date.now()}-${safeBase || 'image'}.${safeExt}`;

  const { error: uploadErr } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
  if (uploadErr) throw uploadErr;

  const { data: publicUrlData } = client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(storagePath);

  if (makePrimary) {
    await client.from('product_images').update({ is_primary: false }).eq('product_id', productId);
  }

  const { data: inserted, error: insertErr } = await client
    .from('product_images')
    .insert({
      product_id: productId,
      image_url: publicUrlData.publicUrl,
      storage_path: storagePath,
      alt_text: altText.trim() || null,
      is_primary: makePrimary,
      sort_order: sortOrder,
    })
    .select('*')
    .single();
  if (insertErr) {
    await client.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    throw insertErr;
  }

  if (makePrimary) {
    await client
      .from('products')
      .update({ thumbnail_url: publicUrlData.publicUrl })
      .eq('id', productId);
  }

  return inserted;
}

export async function setPrimaryProductImage(
  productId: string,
  image: ProductImageRow
): Promise<void> {
  const client = requireSupabase();
  await client.from('product_images').update({ is_primary: false }).eq('product_id', productId);
  const { error } = await client
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', image.id);
  if (error) throw error;
  const { error: pErr } = await client
    .from('products')
    .update({ thumbnail_url: image.image_url })
    .eq('id', productId);
  if (pErr) throw pErr;
}

export async function deleteProductImage(
  productId: string,
  image: ProductImageRow,
  remainingImages: ProductImageRow[]
): Promise<void> {
  const client = requireSupabase();
  if (image.storage_path) {
    await client.storage.from(PRODUCT_IMAGES_BUCKET).remove([image.storage_path]);
  }
  const { error } = await client.from('product_images').delete().eq('id', image.id);
  if (error) throw error;

  if (image.is_primary) {
    const nextPrimary = remainingImages.find((img) => img.id !== image.id) ?? null;
    if (nextPrimary) {
      await setPrimaryProductImage(productId, nextPrimary);
    } else {
      await client.from('products').update({ thumbnail_url: null }).eq('id', productId);
    }
  }
}

export async function createProductVariant(
  productId: string,
  values: VariantFormValues
): Promise<ProductVariantRow> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('product_variants')
    .insert({
      product_id: productId,
      variant_name: values.variantName.trim(),
      color: values.color.trim() || null,
      size: values.size.trim() || null,
      sku: values.sku.trim(),
      price_adjustment: values.priceAdjustment ? Number(values.priceAdjustment) : 0,
      is_active: values.isActive,
    })
    .select('*')
    .single();
  if (error) throw error;

  const { error: invErr } = await client.from('inventory').insert({
    product_id: productId,
    variant_id: data.id,
    stock_quantity: Number(values.stockQuantity || '0'),
    reserved_quantity: 0,
    low_stock_threshold: Number(values.lowStockThreshold || '5'),
  });
  if (invErr) throw invErr;

  return data;
}

export async function deleteProductVariant(variantId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('product_variants').delete().eq('id', variantId);
  if (error) throw error;
}
