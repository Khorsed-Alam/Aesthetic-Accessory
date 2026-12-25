import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { getSafeRedirectPath, loginSchema, type LoginFormValues } from '@/schemas/auth.schema';
import { mapAuthError, resendVerificationEmail } from '@/services/auth.service';

/**
 * Customer Login page reproducing Stitch `customer_login/code.html`.
 * Uses live Supabase Auth — zero mock authentication.
 */
export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = getSafeRedirectPath(searchParams.get('redirect'), ROUTES.account);

  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberSession: true },
  });

  const rememberSession = useWatch({ control, name: 'rememberSession' }) ?? true;

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setResendMessage(null);
    setNeedsVerificationEmail(null);
    try {
      await signIn(values.email, values.password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const friendly = mapAuthError(err);
      setServerError(friendly);
      if (friendly.toLowerCase().includes('verify your email')) {
        setNeedsVerificationEmail(values.email.trim().toLowerCase());
      }
    }
  };

  const handleResend = async () => {
    if (!needsVerificationEmail || resending) return;
    setResending(true);
    setResendMessage(null);
    try {
      await resendVerificationEmail(needsVerificationEmail);
      setResendMessage(
        'A fresh verification link has been sent. Check your inbox and spam folder.'
      );
    } catch (err) {
      setServerError(mapAuthError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Welcome Back
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Sign in to access your wishlist, track orders, and manage your saved addresses.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-label text-label-md">{serverError}</p>
            {needsVerificationEmail && (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="self-start font-label text-label-md font-medium underline hover:no-underline cursor-pointer disabled:opacity-60"
              >
                {resending ? 'Sending link…' : 'Resend verification email'}
              </button>
            )}
          </div>
        </div>
      )}

      {resendMessage && (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success"
        >
          {resendMessage}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="login-email">Email Address *</Label>
          <Input
            id="login-email"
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

        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="login-password">Password *</Label>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password && (
            <p className="font-label text-label-md text-error">{errors.password.message}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <Checkbox
              id="login-remember"
              checked={rememberSession}
              onCheckedChange={(checked) => setValue('rememberSession', Boolean(checked))}
            />
            <Label htmlFor="login-remember" className="cursor-pointer font-body text-body-md">
              Keep me signed in
            </Label>
          </div>

          <Link
            to={ROUTES.forgotPassword}
            className="font-label text-label-md text-primary hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Signing In…</span>
            </>
          ) : (
            <>
              <span>Login</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center font-body text-body-md text-on-surface-variant">
        New to Aesthetic Accessory?{' '}
        <Link to={ROUTES.register} className="font-medium text-primary hover:underline">
          Create an Account
        </Link>
      </p>
    </div>
  );
}
