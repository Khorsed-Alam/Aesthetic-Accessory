import * as React from 'react';
import { cn } from '@/lib/utils';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[112px] w-full rounded-lg border border-outline-variant bg-surface-bright px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-error',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
