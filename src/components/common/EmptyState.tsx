import type { ReactNode } from 'react';
import { PackageOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'mx-auto flex max-w-md flex-col items-center gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright px-gutter-lg py-section-sm text-center',
        className
      )}
    >
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-low text-primary">
        {icon ?? <PackageOpen className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
      </div>
      <div className="space-y-gutter-xs">
        <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
      </div>
      {action && <div className="pt-gutter-xs">{action}</div>}
    </div>
  );
}
