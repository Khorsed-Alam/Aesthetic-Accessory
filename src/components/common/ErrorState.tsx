import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this content right now. Please try again.',
  retryLabel = 'Try Again',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'mx-auto flex max-w-md flex-col items-center gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright px-gutter-lg py-section-sm text-center',
        className
      )}
    >
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-error/10 text-error">
        <AlertCircle className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="space-y-gutter-xs">
        <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
      </div>
      {onRetry && (
        <Button type="button" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
