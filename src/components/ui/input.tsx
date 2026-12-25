import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  pill?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', pill = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-10 w-full border border-outline-variant bg-surface-bright px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-error aria-[invalid=true]:focus-visible:ring-error/20',
          pill ? 'rounded-full' : 'rounded-lg',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
