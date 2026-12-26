import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { changePasswordSchema, type ChangePasswordFormValues } from '@/schemas/auth.schema';
import { mapAuthError } from '@/services/auth.service';

/**
 * Authenticated Change Password page (`/account/change-password`).
 * Reauthenticates the user's current password via Supabase Auth before calling `updateUser`.
 */
export function ChangePasswordPage() {
  const { changePassword } = useAuth();
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  const nextPassword = useWatch({ control, name: 'password' }) ?? '';

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setFeedback(null);
    try {
      await changePassword(values.currentPassword, values.password);
      reset();
      setFeedback({
        kind: 'ok',
        text: 'Your current password was verified and your password has been updated securely.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setFeedback({
        kind: 'err',
        text: msg === 'Current password is incorrect.' ? msg : mapAuthError(err),
      });
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <Link
          to={ROUTES.accountSecurity}
          className="inline-flex w-fit items-center gap-1.5 font-label text-label-md text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Back to Security</span>
        </Link>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Change Password
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          For your security, we verify your current password before saving a new one.
        </p>
      </div>

      <section className="rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)] sm:p-8">
        <div className="mb-gutter-md flex items-center gap-gutter-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container text-primary">
            <KeyRound className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Update Credentials</h2>
            <p className="font-label text-label-sm text-on-surface-variant">
              Minimum 8 characters with at least one letter and one number.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.kind === 'err' ? 'alert' : 'status'}
            className={
              feedback.kind === 'ok'
                ? 'mb-gutter-md flex items-center gap-gutter-sm rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
                : 'mb-gutter-md flex items-center gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
            }
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex max-w-md flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="cp-current">Current Password *</Label>
            <PasswordInput
              id="cp-current"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.currentPassword)}
              {...register('currentPassword')}
            />
            {errors.currentPassword && (
              <p className="font-label text-label-md text-error">
                {errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="cp-new">New Password *</Label>
            <PasswordInput
              id="cp-new"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            <PasswordStrength password={nextPassword} />
            {errors.password && (
              <p className="font-label text-label-md text-error">{errors.password.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="cp-confirm">Confirm New Password *</Label>
            <PasswordInput
              id="cp-confirm"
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
                <span>Verifying &amp; Updating…</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </Button>
        </form>
      </section>
    </div>
  );
}
