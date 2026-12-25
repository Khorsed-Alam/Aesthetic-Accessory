import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  'aria-label': string;
  badgeCount?: number;
  showDot?: boolean;
  size?: 'sm' | 'default' | 'lg';
}

const sizeClasses = {
  sm: 'h-8 w-8',
  default: 'h-9 w-9 sm:h-10 sm:w-10',
  lg: 'h-11 w-11',
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    { className, variant = 'ghost', size = 'default', badgeCount, showDot, children, ...props },
    ref
  ) => {
    const hasBadge = typeof badgeCount === 'number' && badgeCount > 0;

    return (
      <span className="relative inline-flex shrink-0">
        <Button
          ref={ref}
          variant={variant}
          size="icon"
          className={cn('rounded-full', sizeClasses[size], className)}
          {...props}
        >
          {children}
        </Button>
        {hasBadge && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-label text-label-sm leading-none text-on-primary tabular-nums"
          >
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
        {showDot && !hasBadge && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-surface-bright"
          />
        )}
      </span>
    );
  }
);
IconButton.displayName = 'IconButton';
