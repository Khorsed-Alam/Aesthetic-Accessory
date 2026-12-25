import type { ProductAvailability } from '@/types/product';

export interface CartItem {
  key: string;
  /** Database `public.cart_items.id` when authenticated and synced to Supabase. */
  serverId?: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  categoryLabel: string;
  variantId?: string;
  variantLabel?: string;
  selectedColor?: string;
  selectedSize?: string;
  unitPrice: number;
  compareAtPrice?: number | null;
  availability: ProductAvailability;
  quantity: number;
  /** Live database stock count when hydrated from Supabase. */
  availableQuantity?: number;
  /** True when the product/variant was deleted, archived, or disabled after being added. */
  isUnavailable?: boolean;
  /** True when live DB price differs from the client snapshot before sync. */
  priceChanged?: boolean;
  previousUnitPrice?: number;
}

export interface ShippingZoneInfo {
  id: string;
  zoneName: string;
  districts: string[];
  deliveryFee: number;
  freeShippingThreshold: number | null;
  estimatedDays: string | null;
}

export interface CartTotals {
  subtotal: number;
  discountSavings: number;
  itemCount: number;
  unavailableCount: number;
}

export interface CartValidationResult {
  items: CartItem[];
  totals: CartTotals;
  warnings: string[];
  hasBlockingIssues: boolean;
}
