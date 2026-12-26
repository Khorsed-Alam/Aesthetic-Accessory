import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Globe,
  Loader2,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { formatDashboardDate } from '@/lib/dashboard-i18n';
import { mapAuthError } from '@/services/auth.service';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

/**
 * Session Management page (`/account/sessions`).
 * Displays real metadata exposed by Supabase Auth for the active session and supports
 * local (`scope: 'local'`) and global (`scope: 'global'`) sign-out.
 * Never fabricates a cross-device history list.
 */
export function SessionsPage() {
  const { user, session, signOut } = useAuth();
  const locale = useDashboardPrefs((s) => s.locale);
  const navigate = useNavigate();

  const [busyScope, setBusyScope] = useState<'local' | 'global' | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSignOut = async (scope: 'local' | 'global') => {
    if (busyScope) return;
    setBusyScope(scope);
    setErrorText(null);
    try {
      await signOut(scope);
      navigate(ROUTES.login, { replace: true });
    } catch (err) {
      setErrorText(mapAuthError(err));
      setBusyScope(null);
    }
  };

  const expiresAtIso = session?.expires_at
    ? new Date(session.expires_at * 1000).toISOString()
    : null;
  const authProvider =
    (user?.app_metadata?.provider as string | undefined)?.toUpperCase() ?? 'EMAIL';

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
          Login Sessions
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Review your active browser session and sign out from this device or all devices at once.
        </p>
      </div>

      {errorText && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {/* Current Session Card */}
      <section className="flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-success-container text-success">
              <MonitorSmartphone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-title text-title-md text-on-surface">Current Browser Session</h2>
              <p className="font-label text-label-sm text-on-surface-variant">{user?.email}</p>
            </div>
          </div>
          <Badge variant="status">Active</Badge>
        </div>

        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-outline-variant bg-surface p-4 sm:grid-cols-2">
          <div>
            <dt className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              Sign-in Method
            </dt>
            <dd className="mt-0.5 font-mono text-label-md text-on-surface">{authProvider}</dd>
          </div>
          <div>
            <dt className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              Last Sign In
            </dt>
            <dd className="mt-0.5 font-label text-label-md text-on-surface">
              {user?.last_sign_in_at
                ? formatDashboardDate(user.last_sign_in_at, locale, true)
                : 'Not available'}
            </dd>
          </div>
          <div>
            <dt className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              Token Expires
            </dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-label text-label-md text-on-surface">
              <Clock className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden="true" />
              <span>
                {expiresAtIso ? formatDashboardDate(expiresAtIso, locale, true) : 'Managed by Auth'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              Account Created
            </dt>
            <dd className="mt-0.5 font-label text-label-md text-on-surface">
              {user?.created_at ? formatDashboardDate(user.created_at, locale) : 'Not available'}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={busyScope !== null}
            onClick={() => void handleSignOut('local')}
          >
            {busyScope === 'local' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Sign Out This Device</span>
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={busyScope !== null}
            onClick={() => void handleSignOut('global')}
          >
            {busyScope === 'global' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Globe className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Sign Out All Devices</span>
          </Button>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-outline-variant bg-surface p-4 font-label text-label-sm text-on-surface-variant">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Supabase client SDKs expose only your current active session token (never other
          devices&apos; tokens or IP histories) for privacy. Use{' '}
          <strong>Sign Out All Devices</strong> whenever you suspect unauthorized access — it
          revokes refresh tokens across every signed-in browser and device.
        </p>
      </div>
    </div>
  );
}
