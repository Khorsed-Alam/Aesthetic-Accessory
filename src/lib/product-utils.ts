import type { ProductBadgeKind } from '@/components/product/ProductBadge';
import type { Product } from '@/types';

export type ProductSortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'bestselling';

export function getProductBadge(
  product: Product
): { kind: ProductBadgeKind; label?: string } | undefined {
  if (product.availability === 'out_of_stock') {
    return { kind: 'out-of-stock', label: 'Out of Stock' };
  }
  if (typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price) {
    const pct = Math.round(
      ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100
    );
    return { kind: 'sale', label: pct >= 5 ? `-${pct}%` : 'Sale' };
  }
  if (product.newArrival) {
    return { kind: 'new', label: 'New Arrival' };
  }
  if (product.bestSeller) {
    return { kind: 'bestseller', label: 'Best Seller' };
  }
  if (product.collection === 'kids') {
    return { kind: 'kids-safe', label: 'Kids' };
  }
  return undefined;
}

export function sortProducts(items: Product[], sortKey: ProductSortKey | string): Product[] {
  const list = [...items];
  switch (sortKey) {
    case 'newest':
      return list.sort((a, b) => Number(b.newArrival) - Number(a.newArrival));
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'bestselling':
      return list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
    case 'featured':
    default:
      return list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
}

export function getDiscountPercent(price: number, compareAtPrice?: number | null): number | null {
  if (typeof compareAtPrice !== 'number' || compareAtPrice <= price) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}
