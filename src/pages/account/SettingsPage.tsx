import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, LogOut } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth.schema';
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from '@/services/account.service';
import { mapAuthError } from '@/services/auth.service';

/**
 * Customer Account Settings page (`/account/settings`):
 * - Change Password (live Supabase Auth `updateUser`)
 * - Notification preferences (live `public.notification_preferences`)
 * - Account verification status & Sign Out
 */
export function SettingsPage() {
  const { user, signOut, updatePassword } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  const [pwFeedback, setPwFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [prefFeedback, setPrefFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const prefsQuery = useQuery({
    queryKey: ['account', 'notification_preferences', userId],
    queryFn: () => fetchNotificationPreferences(userId),
    enabled: Boolean(userId),
  });

  const [draftPrefs, setDraftPrefs] = useState<{
    email_enabled: boolean;
    sms_enabled: boolean;
    order_updates: boolean;
    promo_updates: boolean;
  } | null>(null);

  const prefs = draftPrefs ?? {
    email_enabled: prefsQuery.data?.email_enabled ?? true,
    sms_enabled: prefsQuery.data?.sms_enabled ?? true,
    order_updates: prefsQuery.data?.order_updates ?? true,
    promo_updates: prefsQuery.data?.promo_updates ?? false,
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onChangePassword = async (values: ResetPasswordFormValues) => {
    setPwFeedback(null);
    try {
      await updatePassword(values.password);
      reset();
      setPwFeedback({ kind: 'ok', text: 'Your password has been updated securely.' });
    } catch (err) {
      setPwFeedback({ kind: 'err', text: mapAuthError(err) });
    }
  };

  const onSavePrefs = async () => {
    if (!userId) return;
    setSavingPrefs(true);
    setPrefFeedback(null);
    try {
      await updateNotificationPreferences(userId, prefs);
      await queryClient.invalidateQueries({
        queryKey: ['account', 'notification_preferences', userId],
      });
      setPrefFeedback({ kind: 'ok', text: 'Notification preferences saved.' });
    } catch (err) {
      setPrefFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Security &amp; Preferences
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Account Settings
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Update your password, manage notification preferences, and review your account status.
        </p>
      </div>

      {/* Verification Status */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Email Verification Status</h2>
          <p className="font-label text-label-md text-on-surface-variant">{user?.email}</p>
        </div>
        <Badge variant={user?.email_confirmed_at ? 'status' : 'warning'}>
          {user?.email_confirmed_at ? 'Verified' : 'Pending Verification'}
        </Badge>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:p-gutter-xl">
        <div className="mb-gutter-md flex items-center gap-gutter-sm">
          <KeyRound className="h-5 w-5 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-on-surface">Change Password</h2>
        </div>

        {pwFeedback && (
          <div
            role={pwFeedback.kind === 'err' ? 'alert' : 'status'}
            className={
              pwFeedback.kind === 'ok'
                ? 'mb-gutter-md flex items-center gap-gutter-sm rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
                : 'mb-gutter-md flex items-center gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
            }
          >
            {pwFeedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{pwFeedback.text}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onChangePassword)}
          noValidate
          className="flex max-w-md flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="settings-pw">New Password *</Label>
            <PasswordInput
              id="settings-pw"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && (
              <p className="font-label text-label-md text-error">{errors.password.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="settings-pw-confirm">Confirm New Password *</Label>
            <PasswordInput
              id="settings-pw-confirm"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="font-label text-label-md text-error">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="self-start">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Updating…</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </Button>
        </form>
      </section>

      {/* Notification Preferences */}
      <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg sm:p-gutter-xl">
        <div>
          <h2 className="font-headline text-headline-sm text-on-surface">
            Notification Preferences
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Saved directly to your account; automated email/SMS delivery activates in Phases 08–09.
          </p>
        </div>

        {prefFeedback && (
          <p
            role={prefFeedback.kind === 'err' ? 'alert' : 'status'}
            className={
              prefFeedback.kind === 'ok'
                ? 'font-label text-label-md text-success'
                : 'font-label text-label-md text-error'
            }
          >
            {prefFeedback.text}
          </p>
        )}

        <div className="flex flex-col gap-gutter-sm">
          {(
            [
              ['order_updates', 'Order status updates'],
              ['email_enabled', 'Email notifications'],
              ['sms_enabled', 'SMS notifications'],
              ['promo_updates', 'Seasonal offers & new arrivals'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center gap-gutter-sm">
              <Checkbox
                id={`pref-${key}`}
                checked={prefs[key]}
                onCheckedChange={(checked) => setDraftPrefs({ ...prefs, [key]: Boolean(checked) })}
              />
              <Label htmlFor={`pref-${key}`} className="cursor-pointer font-body">
                {label}
              </Label>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={savingPrefs}
          onClick={onSavePrefs}
          className="self-start"
        >
          {savingPrefs ? 'Saving…' : 'Save Preferences'}
        </Button>
      </section>

      {/* Session / Logout */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low p-gutter-lg">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Sign Out</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            End your current session on this browser.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleLogout}>
          <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>Logout</span>
        </Button>
      </section>
    </div>
  );
}
