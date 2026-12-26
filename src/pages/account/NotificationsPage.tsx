import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Bell, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from '@/services/account.service';
import { mapAuthError } from '@/services/auth.service';

/**
 * Dedicated Notification Preferences page (`/account/notifications`)
 * backed by `public.notification_preferences`.
 */
export function NotificationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [draft, setDraft] = useState<{
    email_enabled: boolean;
    sms_enabled: boolean;
    order_updates: boolean;
    promo_updates: boolean;
  } | null>(null);

  const prefsQuery = useQuery({
    queryKey: ['account', 'notification_preferences', userId],
    queryFn: () => fetchNotificationPreferences(userId),
    enabled: Boolean(userId),
  });

  const prefs = draft ?? {
    email_enabled: prefsQuery.data?.email_enabled ?? true,
    sms_enabled: prefsQuery.data?.sms_enabled ?? true,
    order_updates: prefsQuery.data?.order_updates ?? true,
    promo_updates: prefsQuery.data?.promo_updates ?? false,
  };

  const handleSave = async () => {
    if (!userId || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateNotificationPreferences(userId, prefs);
      await queryClient.invalidateQueries({
        queryKey: ['account', 'notification_preferences', userId],
      });
      setFeedback({ kind: 'ok', text: 'Notification preferences saved.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setSaving(false);
    }
  };

  const options = [
    {
      key: 'order_updates' as const,
      title: 'Order Updates',
      desc: 'Receive confirmation, dispatch, and delivery status updates.',
    },
    {
      key: 'email_enabled' as const,
      title: 'Email Notifications',
      desc: 'Allow transactional and account security emails.',
    },
    {
      key: 'sms_enabled' as const,
      title: 'SMS Notifications',
      desc: 'Courier alerts once Bangladesh SMS delivery is enabled.',
    },
    {
      key: 'promo_updates' as const,
      title: 'Offers & New Arrivals',
      desc: 'Occasional seasonal collections and gift set highlights.',
    },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Communication
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          Notification Preferences
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Choose how Aesthetic Accessory contacts you about orders, security alerts, and updates.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)] sm:p-8">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-primary" strokeWidth={1.6} aria-hidden="true" />
          <h2 className="font-headline text-headline-sm text-on-surface">Channels</h2>
        </div>

        {feedback && (
          <div
            role={feedback.kind === 'err' ? 'alert' : 'status'}
            className={
              feedback.kind === 'ok'
                ? 'flex items-center gap-2 rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
                : 'flex items-center gap-2 rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
            }
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="divide-y divide-outline-variant/60">
          {options.map(({ key, title, desc }) => (
            <div key={key} className="flex items-start justify-between gap-4 py-3.5">
              <div>
                <Label htmlFor={`notif-${key}`} className="cursor-pointer font-title text-title-md">
                  {title}
                </Label>
                <p className="font-body text-body-md text-on-surface-variant">{desc}</p>
              </div>
              <Checkbox
                id={`notif-${key}`}
                checked={prefs[key]}
                onCheckedChange={(checked) => setDraft({ ...prefs, [key]: Boolean(checked) })}
              />
            </div>
          ))}
        </div>

        <Button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="self-start"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <span>Save Preferences</span>
          )}
        </Button>
      </section>
    </div>
  );
}
