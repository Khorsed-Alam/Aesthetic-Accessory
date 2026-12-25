import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLoading } from '@/components/auth/AuthLoading';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth.schema';
import { mapAuthError } from '@/services/auth.service';

/**
 * Password Recovery completion page (`/reset-password`).
 * Requires a valid Supabase recovery session from the email link.
 */
export function ResetPasswordPage() {
  const { session, isLoading, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const hasUrlError =
    typeof window !== 'undefined' &&
    (window.location.hash.includes('error=') || window.location.search.includes('error='));

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = useWatch({ control, name: 'password' }) ?? '';

  if (isLoading) {
    return <AuthLoading label="Validating recovery link…" />;
  }

  if (success) {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-container text-success">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Password Updated
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Your password has been updated securely. You can now continue to your account.
        </p>
        <Button type="button" onClick={() => navigate(ROUTES.account, { replace: true })}>
          Go to My Account
        </Button>
      </div>
    );
  }

  if (hasUrlError || !session) {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-error">
          <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Reset Link Invalid or Expired
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          This password reset link is missing, invalid, or has expired. Please request a fresh reset
          email to continue safely.
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <Button asChild>
            <Link to={ROUTES.forgotPassword}>Request New Reset Link</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={ROUTES.login}>Back to Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      await updatePassword(values.password);
      setSuccess(true);
    } catch (err) {
      setServerError(mapAuthError(err));
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col items-start gap-gutter-xs">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-container text-primary">
          <KeyRound className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Set a New Password
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Choose a strong password for your Aesthetic Accessory account.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <p className="font-label text-label-md">{serverError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="reset-password">New Password *</Label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            placeholder="At least 8 characters with letters & numbers"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          <PasswordStrength password={passwordValue} />
          {errors.password && (
            <p className="font-label text-label-md text-error">{errors.password.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="reset-confirm">Confirm New Password *</Label>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            showToggleLabel={{ show: 'Show confirm password', hide: 'Hide confirm password' }}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="font-label text-label-md text-error">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Updating Password…</span>
            </>
          ) : (
            <span>Update Password</span>
          )}
        </Button>
      </form>
    </div>
  );
}
