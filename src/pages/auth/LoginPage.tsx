import { useState, type FormEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Loader2, Mail, Smartphone } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import {
  emailOtpRequestSchema,
  getSafeRedirectPath,
  loginSchema,
  type LoginFormValues,
} from '@/schemas/auth.schema';
import {
  checkCurrentUserIsStaff,
  mapAuthError,
  resendVerificationEmail,
} from '@/services/auth.service';

/**
 * Customer & Staff Login page reproducing Stitch `customer_login/code.html`.
 * Supports Email + Password, Email OTP, and honest Phone OTP pending state.
 * Admins/staff without an explicit `?redirect=` are routed directly to `/admin`.
 */
export function LoginPage() {
  const { signIn, sendOtp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirectPath(rawRedirect, ROUTES.account);

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const [otpEmail, setOtpEmail] = useState('');
  const [otpSending, setOtpSending] = useState(false);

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

  const onSubmitPassword = async (values: LoginFormValues) => {
    setServerError(null);
    setResendMessage(null);
    setNeedsVerificationEmail(null);
    try {
      await signIn(values.email, values.password);
      if (!rawRedirect) {
        const isStaff = await checkCurrentUserIsStaff();
        navigate(isStaff ? ROUTES.admin : ROUTES.account, { replace: true });
        return;
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const friendly = mapAuthError(err);
      setServerError(friendly);
      if (friendly.toLowerCase().includes('verify your email')) {
        setNeedsVerificationEmail(values.email.trim().toLowerCase());
      }
    }
  };

  const onSendOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otpSending) return;
    setServerError(null);
    setResendMessage(null);

    const parsed = emailOtpRequestSchema.safeParse({ email: otpEmail });
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? 'Enter a valid email address.');
      return;
    }

    setOtpSending(true);
    try {
      await sendOtp(parsed.data.email, false);
      const q = new URLSearchParams({ email: parsed.data.email.trim().toLowerCase() });
      if (rawRedirect) q.set('redirect', redirectTarget);
      navigate(`${ROUTES.verifyOtp}?${q.toString()}`);
    } catch (err) {
      setServerError(mapAuthError(err));
    } finally {
      setOtpSending(false);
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
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Welcome Back
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Sign in to access your wishlist, track orders, and manage your saved addresses.
        </p>
      </div>

      {/* Sign-in Method Switcher */}
      <div
        role="tablist"
        aria-label="Sign-in method"
        className="grid grid-cols-2 gap-1 rounded-xl border border-outline-variant bg-surface p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'password'}
          onClick={() => {
            setMode('password');
            setServerError(null);
          }}
          className={cn(
            'cursor-pointer rounded-lg px-3 py-2 font-label text-label-md font-medium transition-colors',
            mode === 'password'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-primary'
          )}
        >
          Password
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'otp'}
          onClick={() => {
            setMode('otp');
            setServerError(null);
          }}
          className={cn(
            'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-label text-label-md font-medium transition-colors',
            mode === 'otp'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-primary'
          )}
        >
          <Mail className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Email OTP</span>
        </button>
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
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="cursor-pointer font-label text-label-md font-medium underline hover:no-underline disabled:opacity-60"
                >
                  {resending ? 'Sending link…' : 'Resend verification email'}
                </button>
                <Link
                  to={`${ROUTES.verifyOtp}?email=${encodeURIComponent(needsVerificationEmail)}`}
                  className="font-label text-label-md font-medium underline hover:no-underline"
                >
                  Enter 6-digit OTP
                </Link>
              </div>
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

      {mode === 'password' ? (
        <form
          onSubmit={handleSubmit(onSubmitPassword)}
          noValidate
          className="flex flex-col gap-gutter-md"
        >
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
      ) : (
        <form onSubmit={onSendOtp} noValidate className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="login-otp-email">Registered Email Address *</Label>
            <Input
              id="login-otp-email"
              type="email"
              autoComplete="email"
              value={otpEmail}
              onChange={(e) => setOtpEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <p className="font-label text-[11px] text-on-surface-variant">
              We&apos;ll send a 6-digit code to existing accounts. No password needed.
            </p>
          </div>

          <Button type="submit" size="lg" disabled={otpSending} className="w-full">
            {otpSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Sending OTP…</span>
              </>
            ) : (
              <>
                <span>Send 6-Digit Email Code</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      )}

      {/* Honest Phone OTP status */}
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface px-3 py-2 font-label text-[11px] text-on-surface-variant">
        <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>
          Phone OTP (+880 SMS) is prepared for future activation once a paid SMS gateway is
          configured.
        </span>
      </div>

      <p className="text-center font-body text-body-md text-on-surface-variant">
        New to Aesthetic Accessory?{' '}
        <Link to={ROUTES.register} className="font-medium text-primary hover:underline">
          Create an Account
        </Link>
      </p>
    </div>
  );
}
