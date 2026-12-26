import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { changeEmailSchema, changePhoneSchema } from '@/schemas/auth.schema';
import { updateProfile } from '@/services/account.service';
import { mapAuthError } from '@/services/auth.service';

/**
 * Security Center (`/account/security`):
 * - Email verification status & verified Email Change flow
 * - Phone number update with honest SMS OTP pending notice
 * - Links to Change Password, Sessions, and Account Deletion Request
 */
export function SecurityPage() {
  const { user, profile, changeEmail, refreshProfile } = useAuth();

  const [newEmail, setNewEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [phoneInput, setPhoneInput] = useState(profile?.phone ?? '');
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneFeedback, setPhoneFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleEmailChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (emailBusy) return;
    setEmailFeedback(null);

    const parsed = changeEmailSchema.safeParse({ newEmail });
    if (!parsed.success) {
      setEmailFeedback({
        kind: 'err',
        text: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
      });
      return;
    }

    if (parsed.data.newEmail.toLowerCase() === user?.email?.toLowerCase()) {
      setEmailFeedback({
        kind: 'err',
        text: 'Please enter a different email address than your current one.',
      });
      return;
    }

    setEmailBusy(true);
    try {
      await changeEmail(parsed.data.newEmail);
      setNewEmail('');
      setEmailFeedback({
        kind: 'ok',
        text: 'Confirmation link sent! Your email and profile update automatically once verified.',
      });
    } catch (err) {
      setEmailFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setEmailBusy(false);
    }
  };

  const handlePhoneUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || phoneBusy) return;
    setPhoneFeedback(null);

    const parsed = changePhoneSchema.safeParse({ phone: phoneInput });
    if (!parsed.success) {
      setPhoneFeedback({
        kind: 'err',
        text: parsed.error.issues[0]?.message ?? 'Enter a valid Bangladeshi phone number.',
      });
      return;
    }

    setPhoneBusy(true);
    try {
      await updateProfile(user.id, {
        full_name: profile?.full_name ?? '',
        phone: parsed.data.phone.trim(),
        date_of_birth: profile?.date_of_birth ?? null,
      });
      await refreshProfile();
      setPhoneFeedback({
        kind: 'ok',
        text: 'Contact phone number saved to your profile. SMS OTP verification remains pending until a Bangladesh SMS provider is enabled.',
      });
    } catch (err) {
      setPhoneFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setPhoneBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Account Protection
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Security Settings
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage your verified email, contact phone number, password, active sessions, and deletion
          requests.
        </p>
      </div>

      {/* Quick Security Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            to: ROUTES.accountChangePassword,
            icon: KeyRound,
            title: 'Change Password',
            desc: 'Verify current password & update',
          },
          {
            to: ROUTES.accountSessions,
            icon: MonitorSmartphone,
            title: 'Active Sessions',
            desc: 'Review session & sign out everywhere',
          },
          {
            to: ROUTES.accountDelete,
            icon: Trash2,
            title: 'Delete Account',
            desc: 'Submit a deletion request',
          },
        ].map(({ to, icon: Icon, title, desc }) => (
          <Link
            key={to}
            to={to}
            className="aa-dash-card group flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-4 shadow-[var(--shadow-ambient)] hover:border-primary/50"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-title text-label-lg font-semibold text-on-surface">{title}</p>
              <p className="font-label text-[11px] text-on-surface-variant">{desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>

      {/* Change Email */}
      <section className="flex flex-col gap-gutter-md rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-primary" strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">Email Address</h2>
              <p className="font-label text-label-sm text-on-surface-variant">{user?.email}</p>
            </div>
          </div>
          <Badge variant={user?.email_confirmed_at ? 'status' : 'warning'}>
            {user?.email_confirmed_at ? 'Verified' : 'Pending Verification'}
          </Badge>
        </div>

        {emailFeedback && (
          <div
            role={emailFeedback.kind === 'err' ? 'alert' : 'status'}
            className={
              emailFeedback.kind === 'ok'
                ? 'flex items-center gap-2 rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
                : 'flex items-center gap-2 rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
            }
          >
            {emailFeedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{emailFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handleEmailChange} noValidate className="flex max-w-md flex-col gap-3">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="sec-new-email">New Email Address</Label>
            <Input
              id="sec-new-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="newemail@example.com"
            />
            <p className="font-label text-[11px] text-on-surface-variant">
              Supabase Auth sends a confirmation link before updating your account email and syncing
              it to your profile.
            </p>
          </div>
          <Button type="submit" variant="outline" disabled={emailBusy || !newEmail.trim()}>
            {emailBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending Confirmation…</span>
              </>
            ) : (
              <span>Request Email Change</span>
            )}
          </Button>
        </form>
      </section>

      {/* Phone Number & Honest SMS OTP State */}
      <section className="flex flex-col gap-gutter-md rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-primary" strokeWidth={1.6} aria-hidden="true" />
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Mobile Number (Bangladesh)
              </h2>
              <p className="font-label text-label-sm text-on-surface-variant">
                {profile?.phone || 'Not added yet'}
              </p>
            </div>
          </div>
          <Badge variant={profile?.phone_verified_at ? 'status' : 'outline'}>
            {profile?.phone_verified_at ? 'Verified' : 'OTP Pending Provider'}
          </Badge>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-dashed border-outline-variant bg-surface p-3 font-label text-label-sm text-on-surface-variant">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Saving updates your contact phone number for delivery. SMS OTP ownership verification
            for +880 is currently disabled until a paid SMS provider (e.g., Twilio Verify or local
            BD gateway) is configured.
          </span>
        </div>

        {phoneFeedback && (
          <div
            role={phoneFeedback.kind === 'err' ? 'alert' : 'status'}
            className={
              phoneFeedback.kind === 'ok'
                ? 'flex items-center gap-2 rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
                : 'flex items-center gap-2 rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
            }
          >
            {phoneFeedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{phoneFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handlePhoneUpdate} noValidate className="flex max-w-md flex-col gap-3">
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="sec-phone">Contact Phone Number</Label>
            <Input
              id="sec-phone"
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="01712-345678"
            />
          </div>
          <Button type="submit" variant="outline" disabled={phoneBusy}>
            {phoneBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <span>Save Phone Number</span>
            )}
          </Button>
        </form>
      </section>
    </div>
  );
}
