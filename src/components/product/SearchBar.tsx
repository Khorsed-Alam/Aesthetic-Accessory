import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchBarProps {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (query: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSearch,
  placeholder = 'Search necklaces, pearl earrings, kids hair clips…',
  ariaLabel = 'Search accessories',
  className,
}: SearchBarProps) {
  const [internalQuery, setInternalQuery] = useState('');
  const currentValue = value ?? internalQuery;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch?.(currentValue.trim());
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        'flex w-full items-center rounded-full border border-outline-variant bg-surface-bright px-gutter-md py-gutter-sm transition-colors duration-state-change focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
        className
      )}
    >
      <input
        type="search"
        value={currentValue}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(event) => {
          const next = event.target.value;
          if (value === undefined) setInternalQuery(next);
          onChange?.(next);
        }}
        className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
      />
      <button
        type="submit"
        aria-label="Submit search"
        className="inline-flex shrink-0 items-center justify-center pl-gutter-sm text-on-surface-variant transition-colors hover:text-primary cursor-pointer"
      >
        <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </form>
  );
}
