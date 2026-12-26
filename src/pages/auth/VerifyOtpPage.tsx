import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { OtpInput } from '@/components/auth/OtpInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import {
  emailOtpRequestSchema,
  emailOtpVerifySchema,
  getSafeRedirectPath,
} from '@/schemas/auth.schema';
import { checkCurrentUserIsStaff, mapAuthError } from '@/services/auth.service';

const RESEND_COOLDOWN_SEC = 60;

/**
 * Dedicated 6-digit Email OTP verification page (`/verify-otp`).
 * Uses live Supabase Auth `signInWithOtp` (`shouldCreateUser: false`) and `verifyOtp`.
 * Never uses fake OTP values or creates duplicate accounts.
 */
export function VerifyOtpPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialEmail = searchParams.get('email')?.trim() ?? '';
  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirectPath(rawRedirect, ROUTES.account);

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>(initialEmail ? 'verify' : 'request');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleRequestOtp = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (busy || cooldown > 0) return;
    setErrorText(null);
    setStatusText(null);

    const parsed = emailOtpRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorText(parsed.error.issues[0]?.message ?? 'Enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      await sendOtp(parsed.data.email, false);
      setEmail(parsed.data.email.trim().toLowerCase());
      setStep('verify');
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SEC);
      setStatusText(
        'If an account exists for this email, a 6-digit verification code has been sent. Codes typically expire within 1 hour (configurable in Supabase).'
      );
    } catch (err) {
      setErrorText(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setErrorText(null);
    setStatusText(null);

    const parsed = emailOtpVerifySchema.safeParse({ email, token: otp });
    if (!parsed.success) {
      setErrorText(parsed.error.issues[0]?.message ?? 'Enter the 6-digit verification code.');
      return;
    }

    setBusy(true);
    try {
      await verifyOtp(parsed.data.email, parsed.data.token);
      if (!rawRedirect) {
        const isStaff = await checkCurrentUserIsStaff();
        navigate(isStaff ? ROUTES.admin : ROUTES.account, { replace: true });
        return;
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrorText(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
        <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
      </span>

      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Email OTP Verification
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {step === 'request'
            ? 'Request a one-time 6-digit verification code to sign in securely without your password.'
            : `Enter the 6-digit code sent to ${email || 'your email address'}.`}
        </p>
      </div>

      {errorText && (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <p className="font-label text-label-md">{errorText}</p>
        </div>
      )}

      {statusText && (
        <div
          role="status"
          className="flex items-start gap-gutter-sm rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm text-success"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <p className="font-label text-label-md">{statusText}</p>
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequestOtp} noValidate className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="otp-email-input">Registered Email Address *</Label>
            <Input
              id="otp-email-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button type="submit" size="lg" disabled={busy || !email.trim()} className="w-full">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Sending Code…</span>
              </>
            ) : (
              <>
                <span>Send 6-Digit Code</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </>
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} noValidate className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="otp-digit-0">Verification Code *</Label>
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setErrorText(null);
                  setStatusText(null);
                }}
                className="cursor-pointer font-label text-label-sm text-primary hover:underline"
              >
                Change email
              </button>
            </div>
            <OtpInput value={otp} onChange={setOtp} disabled={busy} hasError={Boolean(errorText)} />
            <p className="font-label text-[11px] text-on-surface-variant">
              Tip: You can paste all 6 digits at once. Check your spam folder if you don&apos;t see
              the email within a minute.
            </p>
          </div>

          <Button type="submit" size="lg" disabled={busy || otp.length !== 6} className="w-full">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Verifying…</span>
              </>
            ) : (
              <>
                <span>Verify &amp; Continue</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={busy || cooldown > 0}
            onClick={() => void handleRequestOtp()}
            className="w-full"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
            <span>{cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend 6-Digit Code'}</span>
          </Button>
        </form>
      )}

      <p className="text-center font-body text-body-md text-on-surface-variant">
        Prefer your password?{' '}
        <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
