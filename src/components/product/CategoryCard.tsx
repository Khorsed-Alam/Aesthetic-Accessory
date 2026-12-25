import { Link } from 'react-router-dom';
import { ProductImage } from '@/components/product/ProductImage';
import { cn } from '@/lib/utils';

export interface CategoryCardProps {
  title: string;
  to: string;
  imageUrl?: string | null;
  imageAlt?: string;
  actionLabel?: string;
  subtitle?: string;
  className?: string;
}

export function CategoryCard({
  title,
  to,
  imageUrl,
  imageAlt,
  actionLabel = 'Explore',
  subtitle,
  className,
}: CategoryCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-bright transition-colors duration-state-change hover:border-rose-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        className
      )}
    >
      <ProductImage src={imageUrl} alt={imageAlt ?? title} aspect="square" />
      <div className="flex flex-col items-start gap-gutter-xs p-gutter-md sm:flex-row sm:items-center sm:justify-between sm:gap-gutter-sm">
        <div className="min-w-0">
          <h3 className="font-title text-title-md text-on-surface truncate">{title}</h3>
          {subtitle && (
            <p className="font-label text-label-md text-on-surface-variant">{subtitle}</p>
          )}
        </div>
        <span className="shrink-0 font-label text-label-md text-primary">{actionLabel}</span>
      </div>
    </Link>
  );
}
