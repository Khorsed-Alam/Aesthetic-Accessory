import type { ProductCollection } from '@/types/product';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  collection: ProductCollection;
  parentSlug?: string;
  featuredOnHome?: boolean;
  subtitle?: string;
  sortOrder: number;
}
