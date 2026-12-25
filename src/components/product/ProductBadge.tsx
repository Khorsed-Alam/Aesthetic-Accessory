import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type ProductBadgeKind = 'sale' | 'new' | 'bestseller' | 'out-of-stock' | 'kids-safe';

export interface ProductBadgeProps {
  kind: ProductBadgeKind;
  label?: string;
  className?: string;
}

const config: Record<
  ProductBadgeKind,
  { text: string; variant: 'sale' | 'status' | 'primary' | 'error' | 'default' }
> = {
  sale: { text: 'Sale', variant: 'sale' },
  new: { text: 'New Arrival', variant: 'status' },
  bestseller: { text: 'Best Seller', variant: 'primary' },
  'out-of-stock': { text: 'Out of Stock', variant: 'error' },
  'kids-safe': { text: 'Kids Safe', variant: 'default' },
};

export function ProductBadge({ kind, label, className }: ProductBadgeProps) {
  const entry = config[kind];
  return (
    <Badge variant={entry.variant} className={cn(className)}>
      {label ?? entry.text}
    </Badge>
  );
}
