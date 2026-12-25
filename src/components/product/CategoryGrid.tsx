import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface CategoryGridProps {
  children: ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}

const columnClasses = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 md:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
};

export function CategoryGrid({ children, columns = 4, className }: CategoryGridProps) {
  return (
    <div
      className={cn(
        'grid items-stretch gap-gutter-md lg:gap-gutter-lg',
        columnClasses[columns],
        className
      )}
    >
      {children}
    </div>
  );
}
