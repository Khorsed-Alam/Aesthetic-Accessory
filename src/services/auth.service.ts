import { siteUrl } from '@/lib/env';
import { requireSupabase } from '@/lib/supabase';

/**
 * Translates raw Supabase Auth or network errors into safe, customer-friendly copy
 * without leaking SQL details, stack traces, or internal configuration.
 */
export function mapAuthError(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message.toLowerCase()
      : '';

  if (message.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please double-check and try again.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox or request a new link.';
  }
  if (message.includes('already registered') || message.includes('user already exists')) {
    return 'An account with this email may already exist. Try signing in or resetting your password.';
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (
    message.includes('token has expired') ||
    message.includes('otp_expired') ||
    message.includes('otp') ||
    message.includes('invalid token') ||
    message.includes('invalid_token') ||
    message.includes('expired') ||
    message.includes('already been used') ||
    message.includes('already used') ||
    message.includes('bad_code_verifier') ||
    message.includes('code verifier') ||
    message.includes('flow state') ||
    message.includes('flow_state') ||
    message.includes('invalid grant')
  ) {
    return 'This verification code or link is invalid, has expired, or was already used. Please request a fresh one.';
  }
  if (message.includes('signups not allowed for otp') || message.includes('user not found')) {
    return 'No account was found with this email address. Please create an account first.';
  }
  if (message.includes('weak password') || message.includes('password should be')) {
    return 'Please choose a stronger password (at least 8 characters with letters and numbers).';
  }
  if (message.includes('same password')) {
    return 'Please choose a new password different from your current password.';
  }
  if (
    message.includes('hook') ||
    message.includes('failed to reach') ||
    message.includes('send-email') ||
    message.includes('smtp') ||
    message.includes('sending confirmation email')
  ) {
    return 'Email verification service is temporarily unavailable. Please contact support or try again shortly.';
  }
  if (message.includes('network') || message.includes('failed to fetch')) {
    return 'Unable to reach our server right now. Check your connection and try again.';
  }
  if (message.includes('not configured')) {
    return 'Authentication service is not configured yet. Please check environment settings.';
  }
  return 'Something went wrong while processing your request. Please try again.';
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface RegisterResult {
  needsEmailConfirmation: boolean;
  possiblyExistingAccount: boolean;
}

export async function signUpWithEmail(input: RegisterInput): Promise<RegisterResult> {
  const supabase = requireSupabase();
  const redirectTo = `${siteUrl}/auth/callback`;

  // IMPORTANT: Never send role, is_admin, or privileged claims from the client.
  // Role assignment (`customer`) is handled strictly by `public.handle_new_user()` trigger.
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: input.fullName.trim(),
        phone: input.phone?.trim() || null,
      },
    },
  });

  if (error) throw error;

  // When email confirmation is enabled, Supabase returns an obfuscated user with empty
  // `identities` array if the email already exists (preventing direct enumeration).
  const possiblyExistingAccount =
    Boolean(data.user) && Array.isArray(data.user?.identities) && data.user.identities.length === 0;

  return {
    needsEmailConfirmation: !data.session,
    possiblyExistingAccount,
  };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOutUser(scope: 'local' | 'global' = 'local') {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut({ scope });
  if (error) throw error;
}

export async function sendEmailOtp(email: string, shouldCreateUser = false) {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: {
      shouldCreateUser,
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });
  if (error) throw error;
}

export async function verifyEmailOtp(email: string, token: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
  return data;
}

export async function verifyCurrentPassword(email: string, currentPassword: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: currentPassword,
  });
  if (error) {
    throw new Error('Current password is incorrect.');
  }
}

export async function changeUserPasswordSecurely(
  email: string,
  currentPassword: string,
  newPassword: string
) {
  await verifyCurrentPassword(email, currentPassword);
  return updateUserPassword(newPassword);
}

export async function requestEmailChange(newEmail: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.updateUser(
    { email: newEmail.trim().toLowerCase() },
    { emailRedirectTo: `${siteUrl}/auth/callback` }
  );
  if (error) throw error;
  return data;
}

export async function checkCurrentUserIsStaff(): Promise<boolean> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('is_admin_or_staff');
  if (error) return false;
  return Boolean(data);
}

export type AuthEventType =
  | 'register'
  | 'email_otp_requested'
  | 'email_verified'
  | 'login_success'
  | 'logout'
  | 'logout_global'
  | 'password_changed'
  | 'email_change_requested'
  | 'account_deletion_requested'
  | 'account_deletion_cancelled';

/**
 * Best-effort immutable audit log helper backed by `public.log_auth_event` RPC
 * (migration 000014). Never throws and silently skips if migration is pending.
 */
export async function logAuthActivity(
  eventType: AuthEventType,
  authMethod: 'password' | 'email_otp' | 'phone_otp' | 'recovery_link' | 'session' | 'system',
  status: 'success' | 'failed' | 'pending' = 'success',
  metadata: Record<string, string | number | boolean | null> = {}
): Promise<void> {
  try {
    const supabase = requireSupabase();
    await supabase.rpc('log_auth_event', {
      p_event_type: eventType,
      p_auth_method: authMethod,
      p_status: status,
      p_metadata: metadata,
    });
  } catch {
    // Non-blocking: audit logging must never break user authentication flows.
  }
}

export async function resendVerificationEmail(email: string) {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });
  if (error) throw error;
}

export async function requestPasswordReset(email: string) {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${siteUrl}/reset-password`,
  });
  if (error) throw error;
}

export async function updateUserPassword(newPassword: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
}

export async function exchangeAuthCodeFromUrl(code: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
  return data;
}
