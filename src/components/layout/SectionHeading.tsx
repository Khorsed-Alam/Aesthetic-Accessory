import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  action,
  className,
}: SectionHeadingProps) {
  if (align === 'center') {
    return (
      <div
        className={cn(
          'mx-auto mb-gutter-xl flex max-w-2xl flex-col items-center gap-gutter-xs text-center',
          className
        )}
      >
        {eyebrow && (
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            {eyebrow}
          </span>
        )}
        <h2 className="font-headline text-headline-lg-mobile text-on-surface text-balance lg:text-headline-lg">
          {title}
        </h2>
        {subtitle && (
          <p className="font-body text-body-md text-on-surface-variant text-pretty">{subtitle}</p>
        )}
        {action && <div className="pt-gutter-sm">{action}</div>}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'mb-gutter-xl flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end',
        className
      )}
    >
      <div className="flex flex-col gap-gutter-xs">
        {eyebrow && (
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            {eyebrow}
          </span>
        )}
        <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          {title}
        </h2>
        {subtitle && <p className="font-body text-body-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
