import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PriceRange } from '@/components/product/PriceRange';
import { cn } from '@/lib/utils';

export interface FilterOption {
  value: string;
  label: string;
  swatchColor?: string;
}

export interface FilterSidebarProps {
  categories: FilterOption[];
  selectedCategories: string[];
  onToggleCategory: (value: string) => void;
  colors?: FilterOption[];
  selectedColors?: string[];
  onToggleColor?: (value: string) => void;
  priceRange: [number, number];
  maxPrice?: number;
  onPriceRangeChange: (value: [number, number]) => void;
  onClearAll: () => void;
  className?: string;
}

export function FilterSidebar({
  categories,
  selectedCategories,
  onToggleCategory,
  colors = [],
  selectedColors = [],
  onToggleColor,
  priceRange,
  maxPrice = 5000,
  onPriceRangeChange,
  onClearAll,
  className,
}: FilterSidebarProps) {
  return (
    <aside
      aria-label="Product filters"
      className={cn(
        'rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg',
        className
      )}
    >
      <div className="mb-gutter-md flex items-center justify-between border-b border-outline-variant pb-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="font-label text-label-md text-primary hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>

      <div className="flex flex-col gap-gutter-lg">
        <fieldset className="flex flex-col gap-gutter-sm">
          <legend className="mb-gutter-xs font-label text-label-lg text-on-surface">
            Category
          </legend>
          {categories.map((cat) => {
            const id = `filter-cat-${cat.value}`;
            const checked = selectedCategories.includes(cat.value);
            return (
              <div key={cat.value} className="flex items-center gap-gutter-sm">
                <Checkbox
                  id={id}
                  checked={checked}
                  onCheckedChange={() => onToggleCategory(cat.value)}
                />
                <Label
                  htmlFor={id}
                  className="font-body text-body-md text-on-surface cursor-pointer"
                >
                  {cat.label}
                </Label>
              </div>
            );
          })}
        </fieldset>

        <div className="border-t border-outline-variant pt-gutter-md">
          <fieldset className="flex flex-col gap-gutter-sm">
            <legend className="mb-gutter-sm font-label text-label-lg text-on-surface">
              Price Range
            </legend>
            <PriceRange min={0} max={maxPrice} value={priceRange} onChange={onPriceRangeChange} />
          </fieldset>
        </div>

        {colors.length > 0 && onToggleColor && (
          <div className="border-t border-outline-variant pt-gutter-md">
            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="mb-gutter-sm font-label text-label-lg text-on-surface">
                Color
              </legend>
              {colors.map((color) => {
                const id = `filter-color-${color.value}`;
                const checked = selectedColors.includes(color.value);
                return (
                  <div key={color.value} className="flex items-center gap-gutter-sm">
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={() => onToggleColor(color.value)}
                    />
                    {color.swatchColor && (
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 shrink-0 rounded-full border border-outline-variant"
                        style={{ backgroundColor: color.swatchColor }}
                      />
                    )}
                    <Label
                      htmlFor={id}
                      className="font-body text-body-md text-on-surface cursor-pointer"
                    >
                      {color.label}
                    </Label>
                  </div>
                );
              })}
            </fieldset>
          </div>
        )}
      </div>
    </aside>
  );
}
