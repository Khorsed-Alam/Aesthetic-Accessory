import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface RatingStarsProps {
  rating: number;
  max?: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingStars({
  rating,
  max = 5,
  reviewCount,
  size = 'md',
  className,
}: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(max, rating));
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <div
      className={cn('inline-flex items-center gap-gutter-xs', className)}
      aria-label={`${clamped} out of ${max} stars`}
    >
      <div className="flex items-center gap-0.5 text-rose-gold" aria-hidden="true">
        {Array.from({ length: max }, (_, idx) => {
          const filled = idx + 1 <= Math.round(clamped);
          return (
            <Star
              key={idx}
              className={cn(
                iconSize,
                filled ? 'fill-rose-gold text-rose-gold' : 'text-outline-variant'
              )}
              strokeWidth={1.5}
            />
          );
        })}
      </div>
      {typeof reviewCount === 'number' && (
        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
          ({reviewCount})
        </span>
      )}
    </div>
  );
}
