import { Slider } from '@/components/ui/slider';
import { cn, formatPrice } from '@/lib/utils';

export interface PriceRangeProps {
  min?: number;
  max?: number;
  step?: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  className?: string;
}

export function PriceRange({
  min = 0,
  max = 5000,
  step = 50,
  value,
  onChange,
  className,
}: PriceRangeProps) {
  return (
    <div className={cn('flex flex-col gap-gutter-sm', className)}>
      <Slider
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(next) => {
          if (next.length === 2) {
            onChange([next[0], next[1]]);
          }
        }}
        aria-label="Price range"
      />
      <div className="flex items-center justify-between font-mono text-label-md text-on-surface-variant tabular-nums">
        <span>{formatPrice(value[0])}</span>
        <span>{formatPrice(value[1])}</span>
      </div>
    </div>
  );
}
