import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { mapAuthError, resendVerificationEmail } from '@/services/auth.service';

const RESEND_COOLDOWN_SEC = 60;

/**
 * Dedicated email verification instructions & resend page (`/verify-email`).
 */
export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const initialEmail = searchParams.get('email') ?? user?.email ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [cooldown, setCooldown] = useState(0);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (user?.email_confirmed_at) {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-container text-success">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Email Already Verified
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Your email (<strong className="text-on-surface">{user.email}</strong>) is verified and
          ready to use.
        </p>
        <Button asChild>
          <Link to={ROUTES.account}>Go to My Account</Link>
        </Button>
      </div>
    );
  }

  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || cooldown > 0 || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      await resendVerificationEmail(email);
      setStatus({
        kind: 'ok',
        text: 'If this email is pending verification, a fresh link has been sent. Please check your inbox and spam folder.',
      });
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setStatus({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-gutter-md">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
        <MailCheck className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
        Verify Your Email
      </h1>
      <p className="font-body text-body-md text-on-surface-variant">
        Click the confirmation link sent to your inbox to activate your Aesthetic Accessory account.
        Need another email? Request a fresh link below.
      </p>

      {status && (
        <div
          role={status.kind === 'err' ? 'alert' : 'status'}
          className={
            status.kind === 'ok'
              ? 'flex items-start gap-gutter-xs rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'flex items-start gap-gutter-xs rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
          }
        >
          {status.kind === 'ok' ? (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{status.text}</span>
        </div>
      )}

      <form onSubmit={handleResend} className="flex w-full flex-col gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <Label htmlFor="verify-email-input">Email Address</Label>
          <Input
            id="verify-email-input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <Button type="submit" variant="outline" disabled={busy || cooldown > 0 || !email.trim()}>
          <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}</span>
        </Button>
      </form>

      <Button asChild>
        <Link to={ROUTES.login}>Back to Login</Link>
      </Button>
    </div>
  );
}
