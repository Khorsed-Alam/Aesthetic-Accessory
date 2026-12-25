import { supabase } from '@/lib/supabase';
import {
  mapBundleToLiveProduct,
  orderCategoriesTree,
  type BrandRow,
  type CategoryRow,
  type InventoryRow,
  type LiveProduct,
  type ProductImageRow,
  type ProductTagRow,
  type ProductVariantRow,
  type RawProductBundle,
  type ReviewRow,
} from '@/services/catalog.mapper';

export interface CatalogQueryParams {
  search?: string;
  categorySlugs?: string[];
  audience?: 'women' | 'kids' | 'general';
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  featuredOnly?: boolean;
  bestSellerOnly?: boolean;
  newArrivalOnly?: boolean;
  tagIds?: string[];
  colors?: string[];
  sortBy?: 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'bestselling';
  page?: number;
  pageSize?: number;
}

export interface PaginatedCatalogResult {
  items: LiveProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CatalogReview {
  id: string;
  title: string | null;
  rating: number;
  comment: string | null;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductDetailsResult {
  product: LiveProduct;
  reviews: CatalogReview[];
  related: LiveProduct[];
}

function getClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured. Check .env.local.');
  }
  return supabase;
}

function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[,()%_*\\]/g, ' ').trim();
}

export async function fetchCategories(): Promise<CategoryRow[]> {
  const client = getClient();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return orderCategoriesTree(data ?? []);
}

export async function fetchBrands(): Promise<BrandRow[]> {
  const client = getClient();
  const { data, error } = await client
    .from('brands')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function fetchProductTags(): Promise<ProductTagRow[]> {
  const client = getClient();
  const { data, error } = await client
    .from('product_tags')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

async function hydrateProducts(
  rows: Array<{
    id: string | null;
    category_id: string | null;
    brand_id: string | null;
    name: string | null;
    slug: string | null;
    sku: string | null;
    short_description: string | null;
    description: string | null;
    price: number | null;
    compare_at_price: number | null;
    thumbnail_url: string | null;
    is_featured: boolean | null;
    is_best_seller: boolean | null;
    is_new_arrival: boolean | null;
    is_active: boolean | null;
    meta_title: string | null;
    meta_description: string | null;
    created_at: string | null;
    updated_at: string | null;
  }>,
  allCategories?: CategoryRow[],
  allBrands?: BrandRow[]
): Promise<LiveProduct[]> {
  const validRows = rows.filter((r): r is typeof r & { id: string } => Boolean(r.id));
  if (validRows.length === 0) return [];

  const client = getClient();
  const productIds = validRows.map((r) => r.id);

  const [imagesRes, variantsRes, inventoryRes, tagAssignRes, reviewsRes, categories, brands] =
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
        .eq('is_active', true),
      client.from('inventory').select('*').in('product_id', productIds),
      client
        .from('product_tag_assignments')
        .select('product_id, tag_id, product_tags(*)')
        .in('product_id', productIds),
      client
        .from('reviews')
        .select('product_id, rating')
        .in('product_id', productIds)
        .eq('status', 'approved'),
      allCategories ? Promise.resolve(allCategories) : fetchCategories(),
      allBrands ? Promise.resolve(allBrands) : fetchBrands(),
    ]);

  const imagesByProduct = new Map<string, ProductImageRow[]>();
  for (const img of imagesRes.data ?? []) {
    const bucket = imagesByProduct.get(img.product_id) ?? [];
    bucket.push(img);
    imagesByProduct.set(img.product_id, bucket);
  }

  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const variant of variantsRes.data ?? []) {
    const bucket = variantsByProduct.get(variant.product_id) ?? [];
    bucket.push(variant);
    variantsByProduct.set(variant.product_id, bucket);
  }

  const inventoryByProduct = new Map<string, InventoryRow[]>();
  for (const inv of inventoryRes.data ?? []) {
    const bucket = inventoryByProduct.get(inv.product_id) ?? [];
    bucket.push(inv);
    inventoryByProduct.set(inv.product_id, bucket);
  }

  const tagsByProduct = new Map<string, ProductTagRow[]>();
  for (const row of tagAssignRes.data ?? []) {
    const tag = row.product_tags;
    if (tag && !Array.isArray(tag)) {
      const bucket = tagsByProduct.get(row.product_id) ?? [];
      bucket.push(tag);
      tagsByProduct.set(row.product_id, bucket);
    }
  }

  const reviewStatsByProduct = new Map<string, { sum: number; count: number }>();
  for (const r of reviewsRes.data ?? []) {
    const prev = reviewStatsByProduct.get(r.product_id) ?? { sum: 0, count: 0 };
    reviewStatsByProduct.set(r.product_id, { sum: prev.sum + r.rating, count: prev.count + 1 });
  }

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const brandById = new Map(brands.map((b) => [b.id, b]));

  return validRows.map((row) => {
    const category = row.category_id ? (categoryById.get(row.category_id) ?? null) : null;
    const parentCategory = category?.parent_id
      ? (categoryById.get(category.parent_id) ?? null)
      : null;
    const brand = row.brand_id ? (brandById.get(row.brand_id) ?? null) : null;
    const rStats = reviewStatsByProduct.get(row.id);

    const bundle: RawProductBundle = {
      id: row.id,
      category_id: row.category_id,
      brand_id: row.brand_id,
      name: row.name ?? 'Untitled Product',
      slug: row.slug ?? row.id,
      sku: row.sku ?? '',
      short_description: row.short_description,
      description: row.description,
      price: Number(row.price ?? 0),
      compare_at_price: row.compare_at_price !== null ? Number(row.compare_at_price) : null,
      thumbnail_url: row.thumbnail_url,
      is_featured: Boolean(row.is_featured),
      is_best_seller: Boolean(row.is_best_seller),
      is_new_arrival: Boolean(row.is_new_arrival),
      is_active: Boolean(row.is_active),
      meta_title: row.meta_title,
      meta_description: row.meta_description,
      created_at: row.created_at ?? '',
      updated_at: row.updated_at ?? '',
      category,
      parentCategory,
      brand,
      images: imagesByProduct.get(row.id) ?? [],
      variants: variantsByProduct.get(row.id) ?? [],
      inventory: inventoryByProduct.get(row.id) ?? [],
      tags: tagsByProduct.get(row.id) ?? [],
      reviewsSummary: rStats
        ? {
            averageRating: Number((rStats.sum / rStats.count).toFixed(1)),
            count: rStats.count,
          }
        : null,
    };

    return mapBundleToLiveProduct(bundle);
  });
}

function expandCategoryIds(categories: CategoryRow[], slugs: string[]): string[] {
  const matchedIds = new Set<string>();
  const slugSet = new Set(slugs);
  for (const cat of categories) {
    if (slugSet.has(cat.slug)) {
      matchedIds.add(cat.id);
      for (const child of categories) {
        if (child.parent_id === cat.id) {
          matchedIds.add(child.id);
        }
      }
    }
  }
  return Array.from(matchedIds);
}

/**
 * Queries the public `storefront_products` view with server-side pagination,
 * filtering, sorting, and search (never exposes `cost_price` or downloads full table).
 */
export async function fetchStorefrontProducts(
  params: CatalogQueryParams = {}
): Promise<PaginatedCatalogResult> {
  const client = getClient();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(48, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const [categories, brands] = await Promise.all([fetchCategories(), fetchBrands()]);

  let allowedIds: string[] | null = null;

  if (params.tagIds && params.tagIds.length > 0) {
    const { data: tagRows, error: tagErr } = await client
      .from('product_tag_assignments')
      .select('product_id')
      .in('tag_id', params.tagIds);
    if (tagErr) throw tagErr;
    allowedIds = Array.from(new Set((tagRows ?? []).map((r) => r.product_id)));
    if (allowedIds.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
  }

  if (params.inStockOnly) {
    const { data: invRows, error: invErr } = await client
      .from('inventory')
      .select('product_id, available_quantity')
      .gt('available_quantity', 0);
    if (invErr) throw invErr;
    const inStockIds = new Set((invRows ?? []).map((r) => r.product_id));
    allowedIds = allowedIds
      ? allowedIds.filter((id) => inStockIds.has(id))
      : Array.from(inStockIds);
    if (allowedIds.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
  }

  if (params.colors && params.colors.length > 0) {
    const colorPatterns = params.colors
      .map((c) => `color.ilike.%${sanitizeSearchTerm(c)}%`)
      .join(',');
    const { data: vRows, error: vErr } = await client
      .from('product_variants')
      .select('product_id')
      .eq('is_active', true)
      .or(colorPatterns);
    if (vErr) throw vErr;
    const colorIds = new Set((vRows ?? []).map((r) => r.product_id));
    allowedIds = allowedIds ? allowedIds.filter((id) => colorIds.has(id)) : Array.from(colorIds);
    if (allowedIds.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
  }

  let query = client
    .from('storefront_products')
    .select('*', { count: 'exact' })
    .eq('is_active', true);

  if (allowedIds) {
    query = query.in('id', allowedIds);
  }

  if (params.categorySlugs && params.categorySlugs.length > 0) {
    const categoryIds = expandCategoryIds(categories, params.categorySlugs);
    if (categoryIds.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
    query = query.in('category_id', categoryIds);
  } else if (params.audience) {
    const audienceCatIds = categories
      .filter((c) => c.category_type === params.audience)
      .map((c) => c.id);
    if (audienceCatIds.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
    query = query.in('category_id', audienceCatIds);
  }

  if (typeof params.minPrice === 'number' && params.minPrice > 0) {
    query = query.gte('price', params.minPrice);
  }
  if (typeof params.maxPrice === 'number' && params.maxPrice > 0) {
    query = query.lte('price', params.maxPrice);
  }
  if (params.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (params.bestSellerOnly) {
    query = query.eq('is_best_seller', true);
  }
  if (params.newArrivalOnly) {
    query = query.eq('is_new_arrival', true);
  }

  const term = params.search ? sanitizeSearchTerm(params.search) : '';
  if (term) {
    const matchingCatIds = categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(term.toLowerCase()) || c.slug.includes(term.toLowerCase())
      )
      .map((c) => c.id);
    const clauses = [
      `name.ilike.%${term}%`,
      `sku.ilike.%${term}%`,
      `slug.ilike.%${term}%`,
      `short_description.ilike.%${term}%`,
      `description.ilike.%${term}%`,
    ];
    if (matchingCatIds.length > 0) {
      clauses.push(`category_id.in.(${matchingCatIds.join(',')})`);
    }
    query = query.or(clauses.join(','));
  }

  switch (params.sortBy) {
    case 'price-asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price-desc':
      query = query.order('price', { ascending: false });
      break;
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    case 'bestselling':
      query = query
        .order('is_best_seller', { ascending: false })
        .order('created_at', { ascending: false });
      break;
    case 'featured':
    default:
      query = query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
      break;
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  let items = await hydrateProducts(data ?? [], categories, brands);

  // `compare_at_price > price` cannot be expressed in simple PostgREST column filter without RPC;
  // apply cleanly when `onSaleOnly` is toggled.
  let total = count ?? items.length;
  if (params.onSaleOnly) {
    items = items.filter(
      (item) => typeof item.compareAtPrice === 'number' && item.compareAtPrice > item.price
    );
    total = items.length;
  }

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchSearchSuggestions(
  queryText: string,
  limit = 6
): Promise<
  Array<{
    id: string;
    name: string;
    slug: string;
    sku: string;
    price: number;
    thumbnailUrl: string | null;
  }>
> {
  const term = sanitizeSearchTerm(queryText);
  if (term.length < 2) return [];
  const client = getClient();
  const { data, error } = await client
    .from('storefront_products')
    .select('id, name, slug, sku, price, thumbnail_url')
    .eq('is_active', true)
    .or(`name.ilike.%${term}%,sku.ilike.%${term}%,slug.ilike.%${term}%`)
    .limit(limit);

  if (error) throw error;
  return (data ?? [])
    .filter((r): r is typeof r & { id: string; slug: string; name: string; sku: string } =>
      Boolean(r.id && r.slug && r.name && r.sku)
    )
    .map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      sku: r.sku,
      price: Number(r.price ?? 0),
      thumbnailUrl: r.thumbnail_url,
    }));
}

export async function fetchAvailableColors(): Promise<string[]> {
  const client = getClient();
  const { data, error } = await client
    .from('product_variants')
    .select('color')
    .eq('is_active', true)
    .not('color', 'is', null);
  if (error) throw error;
  return Array.from(
    new Set((data ?? []).map((r) => r.color?.trim()).filter((c): c is string => Boolean(c)))
  ).sort();
}

export async function fetchProductDetailsBySlug(
  slug: string
): Promise<ProductDetailsResult | null> {
  const client = getClient();
  const { data, error } = await client
    .from('storefront_products')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw error;
  if (!data?.id) return null;

  const [categories, brands] = await Promise.all([fetchCategories(), fetchBrands()]);
  const hydrated = await hydrateProducts([data], categories, brands);
  const product = hydrated[0];
  if (!product) return null;

  const [reviewsRes, relatedRes] = await Promise.all([
    client
      .from('reviews')
      .select('id, title, rating, comment, is_verified_purchase, created_at')
      .eq('product_id', product.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(20),
    product.categoryId
      ? client
          .from('storefront_products')
          .select('*')
          .eq('is_active', true)
          .eq('category_id', product.categoryId)
          .neq('id', product.id)
          .limit(4)
      : client
          .from('storefront_products')
          .select('*')
          .eq('is_active', true)
          .neq('id', product.id)
          .limit(4),
  ]);

  const reviews: CatalogReview[] = (
    (reviewsRes.data ?? []) as Array<
      Pick<ReviewRow, 'id' | 'title' | 'rating' | 'comment' | 'is_verified_purchase' | 'created_at'>
    >
  ).map((r) => ({
    id: r.id,
    title: r.title,
    rating: r.rating,
    comment: r.comment,
    isVerifiedPurchase: r.is_verified_purchase,
    createdAt: r.created_at,
  }));

  const related = await hydrateProducts(relatedRes.data ?? [], categories, brands);

  return { product, reviews, related };
}

export async function fetchProductsByIds(ids: string[]): Promise<LiveProduct[]> {
  if (ids.length === 0) return [];
  const client = getClient();
  const { data, error } = await client
    .from('storefront_products')
    .select('*')
    .in('id', ids)
    .eq('is_active', true);

  if (error) throw error;
  return hydrateProducts(data ?? []);
}

export async function fetchHomeCatalogSections(): Promise<{
  categories: CategoryRow[];
  featured: LiveProduct[];
  newArrivals: LiveProduct[];
  bestSellers: LiveProduct[];
}> {
  const [categories, featuredRes, newRes, bestRes] = await Promise.all([
    fetchCategories(),
    fetchStorefrontProducts({ featuredOnly: true, pageSize: 4, sortBy: 'featured' }),
    fetchStorefrontProducts({ newArrivalOnly: true, pageSize: 4, sortBy: 'newest' }),
    fetchStorefrontProducts({ bestSellerOnly: true, pageSize: 4, sortBy: 'bestselling' }),
  ]);

  return {
    categories,
    featured: featuredRes.items,
    newArrivals: newRes.items,
    bestSellers: bestRes.items,
  };
}
