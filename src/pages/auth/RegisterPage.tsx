import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { registerSchema, type RegisterFormValues } from '@/schemas/auth.schema';
import { mapAuthError, resendVerificationEmail } from '@/services/auth.service';

const RESEND_COOLDOWN_SEC = 60;

/**
 * Customer Registration page reproducing Stitch `customer_registration/code.html`.
 * Never transmits role or privilege claims from the browser.
 */
export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const passwordValue = useWatch({ control, name: 'password' }) ?? '';
  const acceptTerms = useWatch({ control, name: 'acceptTerms' }) ?? false;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    setResendStatus(null);
    try {
      const result = await signUp({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });

      if (!result.needsEmailConfirmation) {
        navigate(ROUTES.account, { replace: true });
        return;
      }

      setRegisteredEmail(values.email.trim().toLowerCase());
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setServerError(mapAuthError(err));
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || cooldown > 0) return;
    setServerError(null);
    setResendStatus(null);
    try {
      await resendVerificationEmail(registeredEmail);
      setResendStatus('If this email is pending verification, a fresh link has been sent.');
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setServerError(mapAuthError(err));
    }
  };

  if (registeredEmail) {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
          <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Check Your Email
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          We sent verification instructions to{' '}
          <strong className="text-on-surface">{registeredEmail}</strong> (if an account is eligible
          for signup). Click the link inside to confirm your email and sign in.
        </p>
        <p className="font-label text-label-md text-on-surface-variant">
          Already registered? Try signing in or using Forgot Password.
        </p>

        {resendStatus && (
          <p
            role="status"
            className="flex items-center gap-gutter-xs rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{resendStatus}</span>
          </p>
        )}

        {serverError && (
          <p role="alert" className="font-label text-label-md text-error">
            {serverError}
          </p>
        )}

        <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
          <Button type="button" variant="outline" disabled={cooldown > 0} onClick={handleResend}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}</span>
          </Button>
          <Button asChild variant="outline">
            <Link to={`${ROUTES.verifyOtp}?email=${encodeURIComponent(registeredEmail)}`}>
              Verify with 6-Digit OTP
            </Link>
          </Button>
          <Button asChild>
            <Link to={ROUTES.login}>Go to Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Aesthetic Accessory Club
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Create Your Account
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Save your favorite accessories, manage delivery addresses, and prepare for faster
          checkout.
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="reg-name">Full Name *</Label>
          <Input
            id="reg-name"
            autoComplete="name"
            placeholder="Your full name"
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="font-label text-label-md text-error">{errors.fullName.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="reg-email">Email Address *</Label>
          <Input
            id="reg-email"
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
          <Label htmlFor="reg-phone">Phone Number (Optional)</Label>
          <Input
            id="reg-phone"
            type="tel"
            autoComplete="tel"
            placeholder="01712-345678"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
          {errors.phone && (
            <p className="font-label text-label-md text-error">{errors.phone.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="reg-password">Password *</Label>
          <PasswordInput
            id="reg-password"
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
          <Label htmlFor="reg-confirm">Confirm Password *</Label>
          <PasswordInput
            id="reg-confirm"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            showToggleLabel={{ show: 'Show confirm password', hide: 'Hide confirm password' }}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="font-label text-label-md text-error">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-1 pt-1">
          <div className="flex items-start gap-gutter-xs">
            <Checkbox
              id="reg-terms"
              checked={acceptTerms}
              onCheckedChange={(checked) =>
                setValue('acceptTerms', Boolean(checked), { shouldValidate: true })
              }
              className="mt-0.5"
            />
            <Label
              htmlFor="reg-terms"
              className="cursor-pointer font-body text-body-md leading-snug"
            >
              I agree to Aesthetic Accessory&apos;s{' '}
              <Link to={ROUTES.terms} className="text-primary hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link to={ROUTES.privacyPolicy} className="text-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </Label>
          </div>
          {errors.acceptTerms && (
            <p className="font-label text-label-md text-error">{errors.acceptTerms.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              <span>Creating Account…</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center font-body text-body-md text-on-surface-variant">
        Already have an account?{' '}
        <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
