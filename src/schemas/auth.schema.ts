import { z } from 'zod';

const bdPhoneRegex = /^(\+?88)?01[3-9]\d{8}$/;

export const optionalPhoneSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || bdPhoneRegex.test(val.replace(/[\s-]/g, '')),
    'Enter a valid Bangladeshi mobile number (e.g. 01712-345678).'
  );

export const requiredPhoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required.')
  .refine(
    (val) => bdPhoneRegex.test(val.replace(/[\s-]/g, '')),
    'Enter a valid Bangladeshi mobile number (e.g. 01712-345678).'
  );

export const passwordPolicySchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/[0-9]/, 'Include at least one number.');

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Please enter your password (at least 6 characters).'),
  rememberSession: z.boolean().optional(),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name.'),
    email: z.string().trim().email('Enter a valid email address.'),
    phone: optionalPhoneSchema.optional(),
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'Please accept the Terms & Conditions and Privacy Policy to continue.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid registered email address.'),
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Please enter your current password.'),
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.password, {
    message: 'New password must be different from your current password.',
    path: ['password'],
  });
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const emailOtpRequestSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});
export type EmailOtpRequestValues = z.infer<typeof emailOtpRequestSchema>;

export const emailOtpVerifySchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code sent to your email.'),
});
export type EmailOtpVerifyValues = z.infer<typeof emailOtpVerifySchema>;

export const changeEmailSchema = z.object({
  newEmail: z.string().trim().email('Please enter a valid new email address.'),
});
export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>;

export const changePhoneSchema = z.object({
  phone: requiredPhoneSchema,
});
export type ChangePhoneFormValues = z.infer<typeof changePhoneSchema>;

export const deleteAccountRequestSchema = z.object({
  reason: z.string().trim().max(500, 'Please keep your reason under 500 characters.').optional(),
  confirmation: z
    .string()
    .trim()
    .refine((val) => val === 'DELETE', 'Type DELETE in uppercase to confirm your request.'),
});
export type DeleteAccountRequestValues = z.infer<typeof deleteAccountRequestSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  phone: optionalPhoneSchema,
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^\d{4}-\d{2}-\d{2}$/.test(val),
      'Enter a valid date (YYYY-MM-DD).'
    ),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Recipient name is required.'),
  phone: requiredPhoneSchema,
  division: z.string().trim().min(1, 'Please select a division.'),
  district: z.string().trim().min(1, 'Please select a district.'),
  city: z.string().trim().min(2, 'Please enter your city or upazila.'),
  area: z.string().trim().max(120, 'Area name is too long.'),
  addressLine: z.string().trim().min(5, 'Please enter your detailed street/house address.'),
  postalCode: z
    .string()
    .trim()
    .refine((val) => val === '' || /^\d{4}$/.test(val), 'Enter a 4-digit postal code.'),
  addressType: z.enum(['home', 'office', 'other']),
  isDefault: z.boolean(),
});
export type AddressFormValues = z.infer<typeof addressSchema>;

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: 'Enter a password' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  const clamped = Math.max(1, Math.min(4, score)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, string> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };
  return { score: clamped, label: labels[clamped] };
}

/**
 * Validates that a redirect target is a safe relative in-app path (prevents open redirects).
 */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = '/account'): string {
  if (!raw) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return fallback;
  }
  return raw;
}
