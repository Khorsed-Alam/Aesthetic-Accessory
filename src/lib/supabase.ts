import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabaseEnv, supabaseEnvError } from '@/lib/env';
import type { Database } from '@/types/database.types';

/**
 * Reusable browser Supabase client.
 * Uses ONLY public frontend environment variables (VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY). NEVER pass service_role keys to frontend code.
 */
export const supabase: SupabaseClient<Database> | null =
  isSupabaseConfigured && supabaseEnv
    ? createClient<Database>(supabaseEnv.VITE_SUPABASE_URL, supabaseEnv.VITE_SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

/**
 * Returns the initialized Supabase client or throws a clear configuration error.
 */
export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      `Supabase client is not configured. ${supabaseEnvError ?? 'Check .env.local.'}`
    );
  }
  return supabase;
}

/**
 * Lightweight connectivity check against the public `storefront_products` view.
 */
export async function checkSupabaseConnection(): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase) {
    return { ok: false, error: supabaseEnvError ?? 'Supabase not configured.' };
  }

  const { error } = await supabase.from('storefront_products').select('id').limit(1);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, error: null };
}
