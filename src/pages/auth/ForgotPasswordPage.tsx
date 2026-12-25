import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/schemas/auth.schema';
import { mapAuthError } from '@/services/auth.service';

const RESEND_COOLDOWN_SEC = 60;

/**
 * Forgot Password page reproducing Stitch `forgot_password/code.html`.
 */
export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    try {
      await resetPassword(values.email);
      setSentEmail(values.email.trim().toLowerCase());
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setServerError(mapAuthError(err));
    }
  };

  const handleResend = async () => {
    if (!sentEmail || cooldown > 0) return;
    setServerError(null);
    try {
      await resetPassword(sentEmail);
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setServerError(mapAuthError(err));
    }
  };

  if (sentEmail) {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
          <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Reset Instructions Sent
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          If an account exists for <strong className="text-on-surface">{sentEmail}</strong>, we sent
          a password reset link. Check your inbox and spam folder.
        </p>

        {serverError && (
          <p role="alert" className="font-label text-label-md text-error">
            {serverError}
          </p>
        )}

        <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
          <Button type="button" variant="outline" disabled={cooldown > 0} onClick={handleResend}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Instructions'}</span>
          </Button>
          <Button asChild>
            <Link to={ROUTES.login}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Back to Login</span>
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setSentEmail(null)}
          className="font-label text-label-md text-primary hover:underline cursor-pointer"
        >
          Try a different email address
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col items-start gap-gutter-sm">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-container text-primary">
          <KeyRound className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Forgot Your Password?
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Enter your registered email address and we&apos;ll send you a secure password reset link.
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
          <Label htmlFor="forgot-email">Email Address *</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email && (
            <p className="font-label text-label-md text-error">{errors.email.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <span>Send Reset Instructions</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <Link
        to={ROUTES.login}
        className="inline-flex items-center justify-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        <span>Back to Login</span>
      </Link>
    </div>
  );
}
