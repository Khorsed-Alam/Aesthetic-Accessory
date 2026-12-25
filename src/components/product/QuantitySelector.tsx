import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface QuantitySelectorProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

export function QuantitySelector({
  value,
  min = 1,
  max = 99,
  onChange,
  disabled = false,
  className,
}: QuantitySelectorProps) {
  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && value < max;

  return (
    <div
      className={cn(
        'inline-flex h-10 items-center rounded-full border border-outline-variant bg-surface-bright',
        disabled && 'opacity-50',
        className
      )}
      role="group"
      aria-label="Quantity selector"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={!canDecrement}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="inline-flex h-full w-10 items-center justify-center rounded-l-full text-on-surface transition-colors hover:bg-surface-container-low hover:text-primary disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
      >
        <Minus className="h-4 w-4" strokeWidth={1.5} />
      </button>
      <span
        aria-live="polite"
        className="min-w-8 text-center font-mono text-mono-md text-on-surface tabular-nums"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={!canIncrement}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="inline-flex h-full w-10 items-center justify-center rounded-r-full text-on-surface transition-colors hover:bg-surface-container-low hover:text-primary disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
      >
        <Plus className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
