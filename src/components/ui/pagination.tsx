import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ currentPage, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex flex-wrap items-center justify-center gap-gutter-sm', className)}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
        <span className="hidden sm:inline">Prev</span>
      </Button>

      <div className="flex items-center gap-gutter-xs">
        {pages.map((page) => {
          const active = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              aria-label={`Page ${page}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onPageChange(page)}
              className={cn(
                'inline-flex h-9 min-w-9 items-center justify-center rounded-full px-gutter-sm font-label text-label-md tabular-nums transition-colors duration-state-change cursor-pointer',
                active
                  ? 'bg-primary text-on-primary'
                  : 'border border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:bg-surface-container-low hover:text-primary'
              )}
            >
              {page}
            </button>
          );
        })}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
      </Button>
    </nav>
  );
}
