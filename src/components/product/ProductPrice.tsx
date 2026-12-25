import { cn, formatPrice } from '@/lib/utils';

export interface ProductPriceProps {
  price: number;
  compareAtPrice?: number | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const priceSizeClasses = {
  sm: 'text-label-md',
  md: 'text-mono-md',
  lg: 'text-title-lg',
};

export function ProductPrice({ price, compareAtPrice, size = 'md', className }: ProductPriceProps) {
  const hasDiscount = typeof compareAtPrice === 'number' && compareAtPrice > price;

  return (
    <div className={cn('flex flex-wrap items-baseline gap-gutter-sm', className)}>
      <span
        className={cn('font-mono font-medium text-primary tabular-nums', priceSizeClasses[size])}
      >
        {formatPrice(price)}
      </span>
      {hasDiscount && (
        <span className="font-label text-label-md text-on-surface-variant line-through tabular-nums">
          {formatPrice(compareAtPrice)}
        </span>
      )}
    </div>
  );
}
