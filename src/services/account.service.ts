import { requireSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

export type ProfileRow = Omit<
  Database['public']['Tables']['profiles']['Row'],
  'preferred_language' | 'phone_verified_at'
> & {
  preferred_language?: string;
  phone_verified_at?: string | null;
};
export type AddressRow = Database['public']['Tables']['addresses']['Row'];
export type NotificationPrefsRow = Database['public']['Tables']['notification_preferences']['Row'];
export type DeletionRequestRow = Database['public']['Tables']['account_deletion_requests']['Row'];

export interface OrderSummaryRow {
  id: string;
  order_number: string;
  order_status: Database['public']['Enums']['order_status_enum'];
  payment_method: Database['public']['Enums']['payment_method_enum'];
  payment_status: Database['public']['Enums']['payment_status_enum'];
  total_amount: number;
  currency: string;
  created_at: string;
  item_count: number;
}

export const AVATAR_BUCKET = 'avatars';
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // Matches bucket limit (2 MB)
export const AVATAR_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_ALLOWED_TYPES.includes(file.type as (typeof AVATAR_ALLOWED_TYPES)[number])) {
    return 'Please upload a JPG, PNG, or WebP image.';
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return 'Image must be 2 MB or smaller.';
  }
  return null;
}

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, email, avatar_url, date_of_birth, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export interface UpdateProfileInput {
  full_name: string;
  phone: string | null;
  date_of_birth: string | null;
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<ProfileRow> {
  const supabase = requireSupabase();
  // Privileged fields (`id`, `email`, `created_at`, `phone_verified_at`) are never written from
  // the client and are additionally locked by `trg_profiles_protect_columns`.
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: input.full_name.trim(),
      phone: input.phone ? input.phone.trim() : null,
      date_of_birth: input.date_of_birth || null,
    })
    .eq('id', userId)
    .select('id, full_name, phone, email, avatar_url, date_of_birth, created_at, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function updatePreferredLanguage(
  userId: string,
  language: 'en' | 'bn'
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('profiles')
    .update({ preferred_language: language })
    .eq('id', userId);

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('preferred_language') || msg.includes('schema cache')) {
      return;
    }
    throw error;
  }
}

function extractOwnedAvatarPath(
  userId: string,
  avatarUrl: string | null | undefined
): string | null {
  if (!avatarUrl) return null;
  const marker = `/object/public/${AVATAR_BUCKET}/`;
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = avatarUrl.slice(idx + marker.length).split('?')[0];
  const decoded = decodeURIComponent(rawPath);
  if (!decoded.startsWith(`${userId}/`)) return null;
  return decoded;
}

export async function uploadAvatar(
  userId: string,
  file: File,
  previousAvatarUrl?: string | null
): Promise<ProfileRow> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabase();
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const ext = extMap[file.type] ?? 'jpg';
  const safePath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage.from(AVATAR_BUCKET).upload(safePath, file, {
    contentType: file.type,
    upsert: true,
    cacheControl: '3600',
  });

  if (uploadError) throw uploadError;

  const { data: publicUrlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(safePath);
  const nextUrl = publicUrlData.publicUrl;

  const { data: profile, error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: nextUrl })
    .eq('id', userId)
    .select('id, full_name, phone, email, avatar_url, date_of_birth, created_at, updated_at')
    .single();

  if (updateError) {
    await supabase.storage.from(AVATAR_BUCKET).remove([safePath]);
    throw updateError;
  }

  const oldPath = extractOwnedAvatarPath(userId, previousAvatarUrl);
  if (oldPath && oldPath !== safePath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }

  return profile;
}

export async function removeAvatar(
  userId: string,
  previousAvatarUrl?: string | null
): Promise<ProfileRow> {
  const supabase = requireSupabase();
  const oldPath = extractOwnedAvatarPath(userId, previousAvatarUrl);
  if (oldPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: null })
    .eq('id', userId)
    .select('id, full_name, phone, email, avatar_url, date_of_birth, created_at, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function fetchAddresses(userId: string): Promise<AddressRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .select(
      'id, user_id, full_name, phone, division, district, city, area, address_line, postal_code, country, address_type, is_default, created_at, updated_at'
    )
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export interface SaveAddressInput {
  full_name: string;
  phone: string;
  division: string;
  district: string;
  city: string;
  area: string | null;
  address_line: string;
  postal_code: string | null;
  address_type: Database['public']['Enums']['address_type_enum'];
  is_default: boolean;
}

export async function createAddress(userId: string, input: SaveAddressInput): Promise<AddressRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .insert({
      user_id: userId,
      full_name: input.full_name.trim(),
      phone: input.phone.trim(),
      division: input.division.trim(),
      district: input.district.trim(),
      city: input.city.trim(),
      area: input.area?.trim() || null,
      address_line: input.address_line.trim(),
      postal_code: input.postal_code?.trim() || null,
      country: 'Bangladesh',
      address_type: input.address_type,
      is_default: input.is_default,
    })
    .select(
      'id, user_id, full_name, phone, division, district, city, area, address_line, postal_code, country, address_type, is_default, created_at, updated_at'
    )
    .single();

  if (error) throw error;
  return data;
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: SaveAddressInput
): Promise<AddressRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .update({
      full_name: input.full_name.trim(),
      phone: input.phone.trim(),
      division: input.division.trim(),
      district: input.district.trim(),
      city: input.city.trim(),
      area: input.area?.trim() || null,
      address_line: input.address_line.trim(),
      postal_code: input.postal_code?.trim() || null,
      address_type: input.address_type,
      is_default: input.is_default,
    })
    .eq('id', addressId)
    .eq('user_id', userId)
    .select(
      'id, user_id, full_name, phone, division, district, city, area, address_line, postal_code, country, address_type, is_default, created_at, updated_at'
    )
    .single();

  if (error) throw error;
  return data;
}

export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function setDefaultAddress(userId: string, addressId: string): Promise<AddressRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('user_id', userId)
    .select(
      'id, user_id, full_name, phone, division, district, city, area, address_line, postal_code, country, address_type, is_default, created_at, updated_at'
    )
    .single();

  if (error) throw error;
  return data;
}

export async function fetchCustomerOrders(userId: string): Promise<OrderSummaryRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_number, order_status, payment_method, payment_status, total_amount, currency, created_at, order_items(quantity)'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    order_number: row.order_number,
    order_status: row.order_status,
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    total_amount: Number(row.total_amount),
    currency: row.currency,
    created_at: row.created_at,
    item_count: Array.isArray(row.order_items)
      ? row.order_items.reduce((sum, it) => sum + (it?.quantity ?? 0), 0)
      : 0,
  }));
}

export async function fetchNotificationPreferences(
  userId: string
): Promise<NotificationPrefsRow | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('id, user_id, email_enabled, sms_enabled, order_updates, promo_updates, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateNotificationPreferences(
  userId: string,
  input: Pick<
    NotificationPrefsRow,
    'email_enabled' | 'sms_enabled' | 'order_updates' | 'promo_updates'
  >
): Promise<NotificationPrefsRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('notification_preferences')
    .upsert(
      {
        user_id: userId,
        email_enabled: input.email_enabled,
        sms_enabled: input.sms_enabled,
        order_updates: input.order_updates,
        promo_updates: input.promo_updates,
      },
      { onConflict: 'user_id' }
    )
    .select('id, user_id, email_enabled, sms_enabled, order_updates, promo_updates, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function fetchLatestDeletionRequest(
  userId: string
): Promise<DeletionRequestRow | null> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('account_deletion_requests')
    .select(
      'id, user_id, reason, status, requested_at, reviewed_at, reviewed_by, admin_note, updated_at'
    )
    .eq('user_id', userId)
    .order('requested_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('account_deletion_requests') || msg.includes('schema cache')) {
      return null;
    }
    throw error;
  }
  return data;
}

export async function submitDeletionRequest(
  userId: string,
  reason?: string
): Promise<DeletionRequestRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('account_deletion_requests')
    .insert({
      user_id: userId,
      reason: reason?.trim() || null,
      status: 'pending',
    })
    .select(
      'id, user_id, reason, status, requested_at, reviewed_at, reviewed_by, admin_note, updated_at'
    )
    .single();

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('account_deletion_requests') || msg.includes('schema cache')) {
      throw new Error(
        'Account deletion requests require migration 000014 to be applied in Supabase first.'
      );
    }
    throw error;
  }
  return data;
}

export async function cancelDeletionRequest(
  userId: string,
  requestId: string
): Promise<DeletionRequestRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('account_deletion_requests')
    .update({ status: 'cancelled' })
    .eq('id', requestId)
    .eq('user_id', userId)
    .select(
      'id, user_id, reason, status, requested_at, reviewed_at, reviewed_by, admin_note, updated_at'
    )
    .single();

  if (error) throw error;
  return data;
}
