import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-gutter-sm whitespace-nowrap rounded-full font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-primary text-on-primary hover:bg-secondary',
        secondary:
          'bg-primary-container text-on-primary-container border border-outline-variant hover:bg-soft-blush-pink',
        soft: 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary',
        outline:
          'border border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:bg-surface-container-low hover:text-primary',
        ghost: 'text-on-surface hover:bg-surface-container-low hover:text-primary',
        destructive: 'bg-error text-on-error hover:bg-error/90',
        link: 'text-primary underline-offset-4 hover:underline rounded-sm',
      },
      size: {
        default: 'h-10 px-gutter-lg py-gutter-sm',
        sm: 'h-9 px-gutter-md text-label-md',
        lg: 'h-12 px-gutter-xl py-gutter-md text-label-lg',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
