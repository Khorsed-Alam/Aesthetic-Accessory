import type { Tables } from '@/types/database.types';
import type {
  Product,
  ProductAvailability,
  ProductCollection,
  ProductColorKey,
  ProductImageAsset,
  ProductVariant,
} from '@/types';

export type CategoryRow = Tables<'categories'>;
export type BrandRow = Tables<'brands'>;
export type ProductImageRow = Tables<'product_images'>;
export type ProductVariantRow = Tables<'product_variants'>;
export type InventoryRow = Tables<'inventory'>;
export type ReviewRow = Tables<'reviews'>;
export type ProductTagRow = Tables<'product_tags'>;
export type StorefrontProductRow = Tables<'storefront_products'>;

/** Safe product column list excluding `cost_price` (column-level REVOKE for anon/authenticated). */
export const SAFE_PRODUCT_COLUMNS =
  'id, category_id, brand_id, name, slug, sku, short_description, description, price, compare_at_price, thumbnail_url, is_featured, is_best_seller, is_new_arrival, is_active, meta_title, meta_description, created_at, updated_at' as const;

export interface RawProductBundle {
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
  category: CategoryRow | null;
  parentCategory: CategoryRow | null;
  brand: BrandRow | null;
  images: ProductImageRow[];
  variants: ProductVariantRow[];
  inventory: InventoryRow[];
  tags: ProductTagRow[];
  reviewsSummary: { averageRating: number; count: number } | null;
}

export interface LiveProduct extends Product {
  categoryId: string | null;
  brandId: string | null;
  brandName: string | null;
  stockQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  updatedAt: string;
  parentCategorySlug: string | null;
  parentCategoryName: string | null;
  rawImages: ProductImageRow[];
  rawVariants: Array<
    ProductVariantRow & {
      stockQuantity: number;
      availableQuantity: number;
      lowStockThreshold: number;
    }
  >;
  reviewAverage: number | null;
  reviewCount: number;
}

function mapColorToKey(color?: string | null): ProductColorKey | undefined {
  if (!color) return undefined;
  const normalized = color.toLowerCase();
  if (normalized.includes('rose gold') || normalized.includes('gold')) return 'rose-gold';
  if (normalized.includes('blush') || normalized.includes('pink')) return 'blush-pink';
  if (normalized.includes('pearl') || normalized.includes('ivory') || normalized.includes('white'))
    return 'pearl-white';
  if (normalized.includes('silver')) return 'sterling-silver';
  if (normalized.includes('pastel') || normalized.includes('mix')) return 'pastel-mix';
  return undefined;
}

function mapColorToHex(color?: string | null): string | undefined {
  if (!color) return undefined;
  const normalized = color.toLowerCase();
  if (normalized.includes('rose gold')) return '#C58B85';
  if (normalized.includes('gold')) return '#D9B98C';
  if (normalized.includes('blush') || normalized.includes('pink')) return '#F2BACB';
  if (normalized.includes('pearl') || normalized.includes('white')) return '#FBF6F8';
  if (normalized.includes('silver')) return '#C8CDD3';
  if (normalized.includes('lavender') || normalized.includes('lilac')) return '#D8C7EA';
  if (normalized.includes('mint')) return '#CFE6DD';
  if (normalized.includes('black')) return '#352B30';
  return '#C58B85';
}

function resolveCollection(category: CategoryRow | null): ProductCollection {
  if (!category) return 'unisex';
  if (category.category_type === 'kids') return 'kids';
  if (category.category_type === 'women') return 'women';
  return 'unisex';
}

function resolveAvailability(availableQty: number, lowStockThreshold: number): ProductAvailability {
  if (availableQty <= 0) return 'out_of_stock';
  if (availableQty <= lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

/**
 * Orders categories hierarchically: each root category followed by its sorted children.
 */
export function orderCategoriesTree(categories: CategoryRow[]): CategoryRow[] {
  const roots = categories
    .filter((c) => !c.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  const ordered: CategoryRow[] = [];
  const used = new Set<string>();
  for (const root of roots) {
    ordered.push(root);
    used.add(root.id);
    const children = categories
      .filter((c) => c.parent_id === root.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    for (const child of children) {
      ordered.push(child);
      used.add(child.id);
    }
  }
  for (const cat of categories) {
    if (!used.has(cat.id)) ordered.push(cat);
  }
  return ordered;
}

export function mapBundleToLiveProduct(bundle: RawProductBundle): LiveProduct {
  const sortedImages = [...bundle.images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return Number(b.is_primary) - Number(a.is_primary);
    return a.sort_order - b.sort_order;
  });

  const imageAssets: ProductImageAsset[] = [];
  for (const img of sortedImages) {
    if (img.image_url) {
      imageAssets.push({ url: img.image_url, alt: img.alt_text || bundle.name });
    }
  }
  if (
    bundle.thumbnail_url &&
    !imageAssets.some((existing) => existing.url === bundle.thumbnail_url)
  ) {
    imageAssets.unshift({ url: bundle.thumbnail_url, alt: bundle.name });
  }

  const baseInv = bundle.inventory.find((row) => row.variant_id === null);
  const activeVariants = bundle.variants.filter((v) => v.is_active);

  const rawVariants = bundle.variants.map((v) => {
    const vInv = bundle.inventory.find((row) => row.variant_id === v.id);
    const stock = vInv?.stock_quantity ?? 0;
    const avail = vInv?.available_quantity ?? Math.max(0, stock - (vInv?.reserved_quantity ?? 0));
    const low = vInv?.low_stock_threshold ?? 5;
    return {
      ...v,
      stockQuantity: stock,
      availableQuantity: avail,
      lowStockThreshold: low,
    };
  });

  const totalVariantAvailable = activeVariants.reduce((sum, v) => {
    const vInv = bundle.inventory.find((row) => row.variant_id === v.id);
    const avail =
      vInv?.available_quantity ??
      Math.max(0, (vInv?.stock_quantity ?? 0) - (vInv?.reserved_quantity ?? 0));
    return sum + avail;
  }, 0);

  const totalVariantStock = activeVariants.reduce((sum, v) => {
    const vInv = bundle.inventory.find((row) => row.variant_id === v.id);
    return sum + (vInv?.stock_quantity ?? 0);
  }, 0);

  const hasVariantInventory = activeVariants.some((v) =>
    bundle.inventory.some((row) => row.variant_id === v.id)
  );

  const stockQuantity = hasVariantInventory
    ? totalVariantStock + (baseInv?.stock_quantity ?? 0)
    : (baseInv?.stock_quantity ?? 0);
  const availableQuantity = hasVariantInventory
    ? totalVariantAvailable +
      (baseInv?.available_quantity ??
        Math.max(0, (baseInv?.stock_quantity ?? 0) - (baseInv?.reserved_quantity ?? 0)))
    : (baseInv?.available_quantity ??
      Math.max(0, (baseInv?.stock_quantity ?? 0) - (baseInv?.reserved_quantity ?? 0)));
  const lowStockThreshold = baseInv?.low_stock_threshold ?? 5;

  const uiVariants: ProductVariant[] = activeVariants.map((v) => {
    const vInv = bundle.inventory.find((row) => row.variant_id === v.id);
    const avail =
      vInv?.available_quantity ??
      Math.max(0, (vInv?.stock_quantity ?? 0) - (vInv?.reserved_quantity ?? 0));
    const inStock = vInv ? avail > 0 : availableQuantity > 0;
    return {
      id: v.id,
      name: v.variant_name,
      color: v.color ?? undefined,
      colorHex: mapColorToHex(v.color),
      colorKey: mapColorToKey(v.color),
      size: v.size ?? undefined,
      priceAdjustment: Number(v.price_adjustment ?? 0),
      inStock,
    };
  });

  const colors = Array.from(
    new Set(uiVariants.map((v) => v.colorKey).filter((key): key is ProductColorKey => Boolean(key)))
  );

  const availability = resolveAvailability(availableQuantity, lowStockThreshold);
  const onOffer =
    typeof bundle.compare_at_price === 'number' && bundle.compare_at_price > bundle.price;

  return {
    id: bundle.id,
    name: bundle.name,
    slug: bundle.slug,
    sku: bundle.sku,
    shortDescription: bundle.short_description ?? '',
    description: bundle.description ?? '',
    price: Number(bundle.price),
    compareAtPrice: bundle.compare_at_price !== null ? Number(bundle.compare_at_price) : null,
    category: bundle.category?.slug ?? 'uncategorized',
    categoryLabel: bundle.category?.name ?? 'Accessories',
    subCategory: bundle.parentCategory?.slug ?? undefined,
    collection: resolveCollection(bundle.category),
    images: imageAssets,
    variants: uiVariants,
    colors,
    material: bundle.brand?.name ? `${bundle.brand.name} Curated` : '',
    availability,
    featured: bundle.is_featured,
    bestSeller: bundle.is_best_seller,
    newArrival: bundle.is_new_arrival,
    onOffer,
    tags: bundle.tags.map((t) => t.name),
    categoryId: bundle.category_id,
    brandId: bundle.brand_id,
    brandName: bundle.brand?.name ?? null,
    stockQuantity,
    availableQuantity,
    lowStockThreshold,
    isActive: bundle.is_active,
    metaTitle: bundle.meta_title,
    metaDescription: bundle.meta_description,
    createdAt: bundle.created_at,
    updatedAt: bundle.updated_at,
    parentCategorySlug: bundle.parentCategory?.slug ?? null,
    parentCategoryName: bundle.parentCategory?.name ?? null,
    rawImages: sortedImages,
    rawVariants,
    reviewAverage: bundle.reviewsSummary?.averageRating ?? null,
    reviewCount: bundle.reviewsSummary?.count ?? 0,
    sampleRating: bundle.reviewsSummary?.averageRating,
    sampleReviewCount: bundle.reviewsSummary?.count,
  };
}
