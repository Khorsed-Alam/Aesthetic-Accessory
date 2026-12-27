import { z } from 'zod';

function normalizeSupabaseUrl(raw: string): { value: string; strippedSubpath: boolean } {
  const trimmed = raw.trim().replace(/\/+$/, '');
  const withoutSubpath = trimmed.replace(/\/(rest|auth|storage|graphql|realtime)\/v1$/i, '');
  return {
    value: withoutSubpath.replace(/\/+$/, ''),
    strippedSubpath: withoutSubpath !== trimmed,
  };
}

function isServiceRoleKey(key: string): boolean {
  if (/^sb_secret_/i.test(key)) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { role?: unknown };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

const normalizedUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL ?? '');
const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
const legacyAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const supabaseEnvSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .trim()
    .url('VITE_SUPABASE_URL must be a valid URL (e.g. https://<project-ref>.supabase.co)')
    .refine(
      (value) => value.startsWith('https://') || value.startsWith('http://localhost'),
      'VITE_SUPABASE_URL must use https:// (or http://localhost for local Supabase)'
    ),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .trim()
    .min(1, 'VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY is required')
    .refine(
      (value) => !isServiceRoleKey(value),
      'Do not use a service_role or sb_secret_ key in frontend VITE_ environment variables'
    ),
});

const rawEnv = {
  VITE_SUPABASE_URL: normalizedUrl.value,
  VITE_SUPABASE_ANON_KEY: publishableKey || legacyAnonKey,
};

const parsed = supabaseEnvSchema.safeParse(rawEnv);

export const supabaseEnv = parsed.success ? parsed.data : null;

export const isSupabaseConfigured = parsed.success;

export const supabaseEnvError = parsed.success
  ? null
  : parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');

export const siteUrl = (
  import.meta.env.VITE_SITE_URL ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173')
).replace(/\/+$/, '');

if (normalizedUrl.strippedSubpath && import.meta.env.DEV) {
  console.warn(
    '[Supabase] Stripped an API subpath (such as /rest/v1) from VITE_SUPABASE_URL. ' +
      'Use only the base project URL (https://<project-ref>.supabase.co).'
  );
}

if (!parsed.success) {
  const detail = supabaseEnvError ?? 'Missing required VITE_SUPABASE_* variables.';
  if (import.meta.env.DEV) {
    console.warn(
      `[Supabase] Environment variables are missing or invalid (${detail}). ` +
        'Copy .env.example to .env.local and add your public Supabase URL and publishable/anon key.'
    );
  } else {
    console.error(
      `[Supabase] Client is not configured in this build (${detail}). ` +
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY) in your hosting environment and redeploy.'
    );
  }
}
