import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Custom tailwind-merge instance that registers all 14 Stitch font-size tokens
 * so `twMerge` never misclassifies `text-label-lg`, `text-mono-md`, etc. as
 * text colors and accidentally strips `text-on-primary` or `text-primary`.
 */
const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-lg',
            'display-lg-mobile',
            'headline-lg',
            'headline-lg-mobile',
            'headline-md',
            'headline-sm',
            'title-lg',
            'title-md',
            'body-lg',
            'body-md',
            'label-lg',
            'label-md',
            'label-sm',
            'mono-md',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}

/**
 * Formats a numeric price in Bangladeshi Taka with thousands separators (e.g. `৳1,250`).
 */
export function formatPrice(amount: number, symbol = '৳'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${new Intl.NumberFormat('en-BD', {
    maximumFractionDigits: Number.isInteger(safeAmount) ? 0 : 2,
  }).format(safeAmount)}`;
}
