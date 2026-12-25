import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export function getEnv(name: string): string {
  return (Deno.env.get(name) ?? '').trim();
}

export function getSiteUrl(): string {
  const configured = getEnv('SITE_URL');
  return configured ? configured.replace(/\/+$/, '') : 'http://localhost:5173';
}

export function getWebhookBaseUrl(): string {
  const supabaseUrl = getEnv('SUPABASE_URL').replace(/\/+$/, '');
  return `${supabaseUrl}/functions/v1/payment-webhook`;
}

export function createServiceClient(): SupabaseClient {
  const url = getEnv('SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ENV_MISSING');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(
  req: Request
): Promise<{ id: string; email: string | null } | null> {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const url = getEnv('SUPABASE_URL');
  const anonKey = getEnv('SUPABASE_ANON_KEY') || getEnv('SUPABASE_PUBLISHABLE_KEY');
  if (!url || !anonKey) return null;

  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function isAdminOrStaff(
  serviceClient: SupabaseClient,
  userId: string
): Promise<boolean> {
  const { data, error } = await serviceClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .in('role', ['admin', 'staff']);
  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}
