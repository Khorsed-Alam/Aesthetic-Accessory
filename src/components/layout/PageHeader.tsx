import type { ReactNode } from 'react';
import { Container } from '@/components/layout/Container';
import { Breadcrumb, type BreadcrumbItem } from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  meta?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, breadcrumbs, meta, className }: PageHeaderProps) {
  return (
    <section className={cn('border-b border-outline-variant bg-surface-bright', className)}>
      <Container className="flex flex-col gap-gutter-sm py-gutter-xl">
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
        <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
              {title}
            </h1>
            {subtitle && (
              <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                {subtitle}
              </p>
            )}
          </div>
          {meta && <div className="shrink-0">{meta}</div>}
        </div>
      </Container>
    </section>
  );
}
