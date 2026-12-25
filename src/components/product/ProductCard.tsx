import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AddToCartButton } from '@/components/product/AddToCartButton';
import { ProductBadge, type ProductBadgeKind } from '@/components/product/ProductBadge';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductPrice } from '@/components/product/ProductPrice';
import { RatingStars } from '@/components/product/RatingStars';
import { WishlistButton } from '@/components/product/WishlistButton';
import { cn } from '@/lib/utils';

export interface ProductCardProps {
  title: string;
  price: number;
  compareAtPrice?: number | null;
  imageUrl?: string | null;
  imageAlt?: string;
  to?: string;
  badge?: ProductBadgeKind;
  badgeLabel?: string;
  rating?: number;
  reviewCount?: number;
  inStock?: boolean;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  onAddToCart?: () => void;
  onQuickView?: () => void;
  className?: string;
}

export function ProductCard({
  title,
  price,
  compareAtPrice,
  imageUrl,
  imageAlt,
  to,
  badge,
  badgeLabel,
  rating,
  reviewCount,
  inStock = true,
  isWishlisted = false,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  className,
}: ProductCardProps) {
  const imageNode = <ProductImage src={imageUrl} alt={imageAlt ?? title} aspect="square" />;

  return (
    <article
      className={cn(
        'group flex h-full flex-col justify-between overflow-hidden rounded-lg border border-outline-variant bg-surface-bright transition-all duration-state-change hover:border-rose-gold hover:shadow-[var(--shadow-ambient)]',
        className
      )}
    >
      <div className="relative">
        {to ? (
          <Link to={to} className="block focus-visible:outline-none">
            {imageNode}
          </Link>
        ) : (
          imageNode
        )}

        {badge && (
          <ProductBadge
            kind={badge}
            label={badgeLabel}
            className="absolute top-2 left-2 max-w-[calc(100%-3rem)] truncate px-2 text-[11px] sm:top-gutter-sm sm:left-gutter-sm sm:max-w-none sm:px-gutter-sm sm:text-label-sm"
          />
        )}

        <WishlistButton
          isWishlisted={isWishlisted}
          onToggle={onToggleWishlist}
          label={isWishlisted ? `Remove ${title} from wishlist` : `Add ${title} to wishlist`}
          className="absolute top-2 right-2 sm:top-gutter-sm sm:right-gutter-sm"
        />

        {onQuickView && (
          <button
            type="button"
            onClick={onQuickView}
            aria-label={`Quick view ${title}`}
            className="absolute bottom-2 left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-outline-variant bg-surface-bright/95 px-3 py-1 font-label text-label-sm text-on-surface opacity-0 transition-opacity duration-state-change hover:border-primary hover:text-primary group-hover:opacity-100 focus-visible:opacity-100 sm:inline-flex cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Quick View</span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-gutter-xs p-2.5 sm:gap-gutter-sm sm:p-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          {to ? (
            <Link
              to={to}
              className="font-title text-title-md text-on-surface transition-colors duration-state-change hover:text-primary line-clamp-2"
            >
              {title}
            </Link>
          ) : (
            <h3 className="font-title text-title-md text-on-surface line-clamp-2">{title}</h3>
          )}

          {typeof rating === 'number' && (
            <RatingStars rating={rating} reviewCount={reviewCount} size="sm" />
          )}

          <ProductPrice price={price} compareAtPrice={compareAtPrice} />
        </div>

        <div className="mt-auto pt-gutter-xs">
          <AddToCartButton inStock={inStock} onAdd={onAddToCart} />
        </div>
      </div>
    </article>
  );
}
