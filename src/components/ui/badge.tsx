import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm leading-none transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-surface-container-low text-on-surface border border-outline-variant',
        primary: 'bg-primary text-on-primary',
        status: 'bg-primary-container text-on-primary-container',
        sale: 'bg-surface-bright text-primary border border-outline-variant',
        success: 'bg-success/10 text-success border border-success/30',
        warning: 'bg-warning-container text-warning border border-warning/30',
        error: 'bg-surface-bright text-error border border-error/40',
        outline: 'bg-transparent text-on-surface-variant border border-outline-variant',
        numeric: 'min-w-4 h-4 px-1 bg-primary text-on-primary tabular-nums',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

// eslint-disable-next-line react-refresh/only-export-components
export { badgeVariants };
