export type ProductCollection = 'women' | 'kids' | 'unisex';

export type ProductAvailability = 'in_stock' | 'low_stock' | 'out_of_stock';

export type ProductColorKey =
  'rose-gold' | 'blush-pink' | 'pearl-white' | 'sterling-silver' | 'pastel-mix';

export interface ProductImageAsset {
  url: string;
  alt: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  color?: string;
  colorHex?: string;
  colorKey?: ProductColorKey;
  size?: string;
  priceAdjustment?: number;
  inStock: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  category: string;
  categoryLabel: string;
  subCategory?: string;
  collection: ProductCollection;
  images: ProductImageAsset[];
  variants: ProductVariant[];
  colors: ProductColorKey[];
  material: string;
  dimensions?: string;
  ageRange?: string;
  availability: ProductAvailability;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  onOffer: boolean;
  tags: string[];
  highlights?: string[];
  specs?: ProductSpec[];
  careInstructions?: string;
  /** Sample design-preview rating only — not real verified sales data. */
  sampleRating?: number;
  /** Sample design-preview review count only — not real verified review data. */
  sampleReviewCount?: number;
}
