import { z } from 'zod';
import { requiredPhoneSchema } from '@/schemas/auth.schema';

export const checkoutAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Recipient name is required.'),
  phone: requiredPhoneSchema,
  email: z
    .string()
    .trim()
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Enter a valid email address.',
    }),
  division: z.string().trim().min(1, 'Please select a division.'),
  district: z.string().trim().min(1, 'Please select a district.'),
  city: z.string().trim().min(2, 'Please enter your city or upazila.'),
  area: z.string().trim().max(120, 'Area name is too long.'),
  addressLine: z.string().trim().min(5, 'Enter house, road, and floor details.'),
  postalCode: z
    .string()
    .trim()
    .refine((val) => val === '' || /^\d{4}$/.test(val), 'Enter a 4-digit postal code.'),
  addressType: z.enum(['home', 'office', 'other']),
  deliveryInstructions: z.string().trim().max(400, 'Keep instructions under 400 characters.'),
  saveAddress: z.boolean(),
});

export type CheckoutAddressValues = z.infer<typeof checkoutAddressSchema>;

export const couponCodeSchema = z.object({
  code: z.string().trim().min(1, 'Enter a coupon code.').max(40, 'Coupon code is too long.'),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300, 'Reason must be under 300 characters.'),
});

export const adminInternalNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(2, 'Enter a short internal note.')
    .max(1000, 'Note must be under 1,000 characters.'),
});
