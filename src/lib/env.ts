import { z } from 'zod';

const supabaseEnvSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .trim()
    .url('VITE_SUPABASE_URL must be a valid URL (e.g. https://<project-ref>.supabase.co)'),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .trim()
    .min(1, 'VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY is required'),
});

const rawEnv = {
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL ?? '',
  VITE_SUPABASE_ANON_KEY:
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '',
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

if (!parsed.success && import.meta.env.DEV) {
  console.warn(
    `[Supabase] Environment variables are missing or invalid (${supabaseEnvError}). ` +
      'Copy .env.example to .env.local and add your public Supabase URL and publishable/anon key.'
  );
}
