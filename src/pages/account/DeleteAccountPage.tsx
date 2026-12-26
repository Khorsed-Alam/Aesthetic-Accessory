import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, ShieldAlert, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { formatDashboardDate } from '@/lib/dashboard-i18n';
import { deleteAccountRequestSchema } from '@/schemas/auth.schema';
import {
  cancelDeletionRequest,
  fetchLatestDeletionRequest,
  submitDeletionRequest,
} from '@/services/account.service';
import { logAuthActivity, mapAuthError } from '@/services/auth.service';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

/**
 * Account Deletion Request page (`/account/delete`).
 * Submits a real deletion request record (`public.account_deletion_requests`) so
 * financial/order audit history is retained per legal requirements. Never pretends
 * an account was deleted instantly from the browser.
 */
export function DeleteAccountPage() {
  const { user } = useAuth();
  const locale = useDashboardPrefs((s) => s.locale);
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  const [reason, setReason] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const reqQuery = useQuery({
    queryKey: ['account', 'deletion_request', userId],
    queryFn: () => fetchLatestDeletionRequest(userId),
    enabled: Boolean(userId),
  });

  const latest = reqQuery.data;
  const hasPending = latest?.status === 'pending' || latest?.status === 'under_review';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId || busy) return;
    setFeedback(null);

    const parsed = deleteAccountRequestSchema.safeParse({ reason, confirmation });
    if (!parsed.success) {
      setFeedback({
        kind: 'err',
        text: parsed.error.issues[0]?.message ?? 'Please type DELETE to confirm.',
      });
      return;
    }

    setBusy(true);
    try {
      await submitDeletionRequest(userId, parsed.data.reason);
      void logAuthActivity('account_deletion_requested', 'session', 'pending');
      setReason('');
      setConfirmation('');
      await queryClient.invalidateQueries({ queryKey: ['account', 'deletion_request', userId] });
      setFeedback({
        kind: 'ok',
        text: 'Your account deletion request has been submitted for review. Your account remains active until review completes.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text:
          err instanceof Error && err.message.includes('000014') ? err.message : mapAuthError(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!userId || !latest || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await cancelDeletionRequest(userId, latest.id);
      void logAuthActivity('account_deletion_cancelled', 'session', 'success');
      await queryClient.invalidateQueries({ queryKey: ['account', 'deletion_request', userId] });
      setFeedback({ kind: 'ok', text: 'Your pending deletion request has been cancelled.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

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
          Delete Account
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Submit a verified request to deactivate or delete your Aesthetic Accessory account.
        </p>
      </div>

      {/* Consequences Warning */}
      <div className="flex items-start gap-3 rounded-2xl border border-error/30 bg-error-container/60 p-5 text-on-error-container">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-error" aria-hidden="true" />
        <div className="space-y-1 font-body text-body-md">
          <p className="font-title text-title-md text-error">Important retention notice</p>
          <p>
            To comply with financial auditing and Bangladesh e-commerce record-keeping rules,
            completed order invoices and payment records are retained in anonymized/archived form.
            Your personal profile, saved addresses, cart, and wishlist will be reviewed for removal
            by an administrator.
          </p>
        </div>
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

      {latest && (
        <section className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-surface">Current Request</h2>
            <Badge
              variant={
                latest.status === 'pending' || latest.status === 'under_review'
                  ? 'warning'
                  : latest.status === 'cancelled'
                    ? 'outline'
                    : 'status'
              }
            >
              {latest.status.replace('_', ' ')}
            </Badge>
          </div>
          <p className="font-label text-label-sm text-on-surface-variant">
            Submitted: {formatDashboardDate(latest.requested_at, locale, true)}
          </p>
          {latest.reason && (
            <p className="font-body text-body-md text-on-surface">Reason: {latest.reason}</p>
          )}
          {latest.status === 'pending' && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleCancel()}
              className="self-start"
            >
              Cancel Pending Request
            </Button>
          )}
        </section>
      )}

      {!hasPending && (
        <section className="rounded-2xl border border-outline-variant bg-surface-bright p-6 shadow-[var(--shadow-ambient)] sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="flex max-w-lg flex-col gap-4">
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="del-reason">Reason (optional)</Label>
              <Textarea
                id="del-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tell us why you're leaving (optional)…"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="del-confirm">
                Type <strong className="font-mono text-error">DELETE</strong> to confirm *
              </Label>
              <Input
                id="del-confirm"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
              />
            </div>

            <Button
              type="submit"
              variant="destructive"
              disabled={busy || confirmation.trim() !== 'DELETE'}
              className="self-start"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting Request…</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Submit Deletion Request</span>
                </>
              )}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
