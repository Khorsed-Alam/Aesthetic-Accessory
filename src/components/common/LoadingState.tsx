import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export interface LoadingStateProps {
  label?: string;
  variant?: 'spinner' | 'grid';
  count?: number;
  className?: string;
}

export function LoadingState({
  label = 'Loading…',
  variant = 'spinner',
  count = 4,
  className,
}: LoadingStateProps) {
  if (variant === 'grid') {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          'grid grid-cols-2 gap-gutter-md md:grid-cols-3 lg:grid-cols-4 lg:gap-gutter-lg',
          className
        )}
      >
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-gutter-sm overflow-hidden rounded-lg border border-outline-variant bg-surface-bright p-gutter-md"
          >
            <Skeleton className="aspect-square w-full rounded-md" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="mt-gutter-xs h-10 w-full rounded-full" />
          </div>
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex min-h-[40vh] w-full flex-col items-center justify-center gap-gutter-sm text-on-surface-variant',
        className
      )}
    >
      <Spinner size="lg" label={label} />
      <p className="font-body text-body-md">{label}</p>
    </div>
  );
}
