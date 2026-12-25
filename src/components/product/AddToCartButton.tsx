import { useEffect, useState } from 'react';
import { Check, Loader2, ShoppingBag } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface AddToCartButtonProps extends Omit<ButtonProps, 'onClick'> {
  onAdd?: () => void;
  label?: string;
  addedLabel?: string;
  fullWidth?: boolean;
  inStock?: boolean;
  isLoading?: boolean;
}

export function AddToCartButton({
  onAdd,
  label = 'Add to Cart',
  addedLabel = 'Added',
  fullWidth = true,
  inStock = true,
  isLoading = false,
  variant = 'soft',
  className,
  disabled,
  ...props
}: AddToCartButtonProps) {
  const [recentlyAdded, setRecentlyAdded] = useState(false);

  useEffect(() => {
    if (!recentlyAdded) return;
    const timer = window.setTimeout(() => setRecentlyAdded(false), 1200);
    return () => window.clearTimeout(timer);
  }, [recentlyAdded]);

  const handleClick = () => {
    if (!inStock || disabled || isLoading) return;
    onAdd?.();
    setRecentlyAdded(true);
  };

  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled || !inStock || isLoading}
      onClick={handleClick}
      className={cn(
        'h-9 px-2.5 text-label-md sm:h-10 sm:px-gutter-lg sm:text-label-lg',
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
      ) : recentlyAdded ? (
        <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      )}
      <span>
        {!inStock ? 'Out of Stock' : isLoading ? 'Adding…' : recentlyAdded ? addedLabel : label}
      </span>
    </Button>
  );
}
