import {
  ArrowRight,
  Bell,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';

/**
 * Account Settings Hub (`/account/settings`).
 * Organizes Security, Change Password (reauthenticated), Sessions, Notification
 * Preferences, and Account Deletion into dedicated focused routes without duplicating forms.
 */
export function SettingsPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut('local');
    navigate(ROUTES.login, { replace: true });
  };

  const settingCards = [
    {
      to: ROUTES.accountSecurity,
      icon: ShieldCheck,
      title: 'Security & Contact Verification',
      desc: 'Change your email address, update your Bangladesh mobile number, and review verification status.',
    },
    {
      to: ROUTES.accountChangePassword,
      icon: KeyRound,
      title: 'Change Password',
      desc: 'Verify your current password securely and set a stronger new password.',
    },
    {
      to: ROUTES.accountSessions,
      icon: MonitorSmartphone,
      title: 'Active Sessions',
      desc: 'Inspect your active session details and sign out of this device or all devices.',
    },
    {
      to: ROUTES.accountNotifications,
      icon: Bell,
      title: 'Notification Preferences',
      desc: 'Control order updates, email notifications, SMS alerts, and offers.',
    },
    {
      to: ROUTES.accountDelete,
      icon: Trash2,
      title: 'Delete Account',
      desc: 'Submit a deletion request while preserving required financial order records.',
      danger: true,
    },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Security &amp; Preferences
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Account Settings
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage your security controls, sessions, email/phone settings, and notifications.
        </p>
      </div>

      {/* Verification Status Summary */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)]">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Email Verification Status</h2>
          <p className="font-label text-label-md text-on-surface-variant">{user?.email}</p>
        </div>
        <Badge variant={user?.email_confirmed_at ? 'status' : 'warning'}>
          {user?.email_confirmed_at ? 'Verified' : 'Pending Verification'}
        </Badge>
      </section>

      {/* Modular Settings Navigation */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {settingCards.map(({ to, icon: Icon, title, desc, danger }) => (
          <Link
            key={to}
            to={to}
            className="aa-dash-card group flex items-start gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] hover:border-primary/50"
          >
            <span
              className={
                danger
                  ? 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-error-container text-error'
                  : 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary'
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-title text-title-md text-on-surface">{title}</h3>
              <p className="mt-1 font-body text-body-md text-on-surface-variant">{desc}</p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>

      {/* Quick Sign Out */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-6">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Sign Out</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Clear your session on this browser and return to the login page.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => void handleLogout()}>
          <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Sign Out</span>
        </Button>
      </section>
    </div>
  );
}
