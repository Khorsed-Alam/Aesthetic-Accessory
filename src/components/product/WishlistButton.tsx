import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WishlistButtonProps {
  isWishlisted?: boolean;
  onToggle?: () => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function WishlistButton({
  isWishlisted = false,
  onToggle,
  label,
  disabled = false,
  className,
}: WishlistButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={isWishlisted}
      aria-label={label ?? (isWishlisted ? 'Remove from wishlist' : 'Add to wishlist')}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-bright text-on-surface transition-all duration-state-change hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 cursor-pointer sm:h-9 sm:w-9',
        isWishlisted && 'text-primary border-primary/40',
        className
      )}
    >
      <Heart
        className={cn(
          'h-4 w-4 transition-transform duration-state-change',
          isWishlisted && 'scale-110 fill-primary text-primary'
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </button>
  );
}
