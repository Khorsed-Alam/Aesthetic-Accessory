import { z } from 'zod';

export function slugifyProductName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const optionalNumberField = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || (!Number.isNaN(Number(val)) && Number(val) >= 0),
    'Enter a valid non-negative number.'
  );

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Product name must be at least 2 characters.')
      .max(160, 'Product name is too long.'),
    slug: z
      .string()
      .trim()
      .min(2, 'Slug is required.')
      .max(180, 'Slug is too long.')
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
    sku: z
      .string()
      .trim()
      .min(2, 'SKU is required.')
      .max(64, 'SKU is too long.')
      .regex(/^[A-Za-z0-9._-]+$/, 'Use letters, numbers, hyphens, dots, or underscores only.'),
    shortDescription: z.string().trim().max(320, 'Keep short description under 320 characters.'),
    description: z.string().trim().max(6000, 'Description is too long.'),
    categoryId: z.string().trim().min(1, 'Please select a category.'),
    brandId: z.string().trim(),
    price: z
      .string()
      .trim()
      .min(1, 'Price is required.')
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Price must be greater than 0.'),
    compareAtPrice: optionalNumberField,
    costPrice: optionalNumberField,
    stockQuantity: z
      .string()
      .trim()
      .min(1, 'Stock quantity is required.')
      .refine(
        (v) => /^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 1000000,
        'Enter a whole number (0 or higher).'
      ),
    lowStockThreshold: z
      .string()
      .trim()
      .min(1, 'Low-stock threshold is required.')
      .refine(
        (v) => /^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 100000,
        'Enter a whole number (0 or higher).'
      ),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    isBestSeller: z.boolean(),
    isNewArrival: z.boolean(),
    metaTitle: z.string().trim().max(120, 'Keep SEO title under 120 characters.'),
    metaDescription: z.string().trim().max(260, 'Keep SEO description under 260 characters.'),
  })
  .refine(
    (data) => {
      if (!data.compareAtPrice) return true;
      return Number(data.compareAtPrice) >= Number(data.price);
    },
    {
      message: 'Compare-at price must be equal to or higher than selling price.',
      path: ['compareAtPrice'],
    }
  );

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const variantFormSchema = z.object({
  variantName: z.string().trim().min(1, 'Variant name is required.').max(120),
  color: z.string().trim().max(60),
  size: z.string().trim().max(60),
  sku: z
    .string()
    .trim()
    .min(2, 'Variant SKU is required.')
    .max(64)
    .regex(/^[A-Za-z0-9._-]+$/, 'Use letters, numbers, hyphens, dots, or underscores only.'),
  priceAdjustment: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || !Number.isNaN(Number(v)),
      'Enter a valid numeric adjustment (e.g. 0, 150, or -50).'
    ),
  stockQuantity: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 0, 'Enter a whole number (0 or higher).'),
  lowStockThreshold: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 0, 'Enter a whole number (0 or higher).'),
  isActive: z.boolean(),
});

export type VariantFormValues = z.infer<typeof variantFormSchema>;
