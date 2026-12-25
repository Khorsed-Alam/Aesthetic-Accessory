import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import {
  exchangeAuthCodeFromUrl,
  mapAuthError,
  resendVerificationEmail,
} from '@/services/auth.service';

const RESEND_COOLDOWN_SEC = 60;

/**
 * Handles Supabase Auth email verification redirects (`/auth/callback`).
 * Supports PKCE `?code=...` exchanges, already-verified sessions, expired links,
 * and safe resend with cooldown.
 */
export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const [status, setStatus] = useState<'verifying' | 'success' | 'already' | 'error'>('verifying');
  const [errorText, setErrorText] = useState<string>('');
  const [resendEmail, setResendEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resendNote, setResendNote] = useState<string | null>(null);
  const attemptedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    let active = true;

    async function run() {
      const code = searchParams.get('code');
      const queryError = searchParams.get('error_description') || searchParams.get('error');
      const hashError = typeof window !== 'undefined' && window.location.hash.includes('error=');

      if (queryError || hashError) {
        if (active) {
          setErrorText(
            'This verification link is invalid or has expired. Request a new link below.'
          );
          setStatus('error');
        }
        return;
      }

      if (code) {
        // Prevent React StrictMode double-invoke from redeeming a single-use PKCE code twice.
        if (attemptedCodeRef.current === code) return;
        attemptedCodeRef.current = code;
        try {
          await exchangeAuthCodeFromUrl(code);
          if (active) setStatus('success');
        } catch (err) {
          if (active) {
            setErrorText(mapAuthError(err));
            setStatus('error');
          }
        }
        return;
      }

      if (!authLoading) {
        if (user) {
          setStatus('already');
        } else {
          setErrorText('No active verification token was found in this URL.');
          setStatus('error');
        }
      }
    }

    void run();
    return () => {
      active = false;
    };
  }, [searchParams, user, authLoading]);

  const handleResend = async () => {
    if (!resendEmail.trim() || cooldown > 0) return;
    setResendNote(null);
    try {
      await resendVerificationEmail(resendEmail);
      setResendNote('If this email is pending verification, a fresh link has been sent.');
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setErrorText(mapAuthError(err));
    }
  };

  if (status === 'verifying') {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <Loader2
          className="h-8 w-8 animate-spin text-primary"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <h1 className="font-headline text-headline-sm text-on-surface">Verifying your email…</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Please wait a moment while we confirm your link securely.
        </p>
      </div>
    );
  }

  if (status === 'success' || status === 'already') {
    return (
      <div className="flex flex-col items-start gap-gutter-md">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-container text-success">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          {status === 'success' ? 'Email Verified!' : 'Already Verified'}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {status === 'success'
            ? 'Your email has been confirmed. Welcome to Aesthetic Accessory!'
            : 'Your account is already verified and signed in.'}
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <Button asChild>
            <Link to={ROUTES.account}>Go to My Account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={ROUTES.home}>Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-gutter-md">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-error">
        <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
        Verification Link Issue
      </h1>
      <p className="font-body text-body-md text-on-surface-variant">{errorText}</p>

      <div className="flex w-full flex-col gap-gutter-xs pt-gutter-xs">
        <Label htmlFor="callback-resend-email">Resend verification link</Label>
        <div className="flex flex-col gap-gutter-sm sm:flex-row">
          <Input
            id="callback-resend-email"
            type="email"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button
            type="button"
            variant="outline"
            disabled={!resendEmail.trim() || cooldown > 0}
            onClick={handleResend}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{cooldown > 0 ? `${cooldown}s` : 'Resend'}</span>
          </Button>
        </div>
        {resendNote && (
          <p role="status" className="font-label text-label-md text-success">
            {resendNote}
          </p>
        )}
      </div>

      <Button asChild>
        <Link to={ROUTES.login}>Back to Login</Link>
      </Button>
    </div>
  );
}
