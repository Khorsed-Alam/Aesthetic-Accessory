import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { adminOrderDetailPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
} from '@/services/checkout.service';
import {
  fetchAdminPaymentDetail,
  fetchRedactedGatewayResponse,
  invokeReconcilePayments,
  mapPaymentError,
  recordAdminRefund,
} from '@/services/payments/payment.service';

/**
 * Admin Payment Detail, Redacted Gateway Response, Webhook & Reconciliation Logs,
 * and Refund Recording (`/admin/payments/:id`).
 */
export function AdminPaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [reconciling, setReconciling] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundRef, setRefundRef] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const detailQuery = useQuery({
    queryKey: ['admin', 'payment', id],
    queryFn: () => fetchAdminPaymentDetail(id ?? ''),
    enabled: Boolean(id),
  });

  const redactedQuery = useQuery({
    queryKey: ['admin', 'payment', id, 'gateway-response'],
    queryFn: () => fetchRedactedGatewayResponse(id ?? ''),
    enabled: Boolean(id),
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'payment', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    ]);
  };

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading payment record…" />;
  }

  const payment = detailQuery.data;
  if (!payment) {
    return (
      <EmptyState
        icon={<CreditCard className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
        title="Payment Not Found"
        description="That payment record does not exist or could not be loaded."
        action={
          <Button asChild>
            <Link to={ROUTES.adminPayments}>Back to Payments</Link>
          </Button>
        }
      />
    );
  }

  const refundedSoFar = payment.refunds
    .filter((r) => r.status !== 'failed' && r.status !== 'rejected')
    .reduce((sum, r) => sum + r.amount, 0);
  const remainingRefundable = Math.max(0, Math.round((payment.amount - refundedSoFar) * 100) / 100);
  const canRefund =
    (payment.paymentStatus === 'paid' || payment.paymentStatus === 'partially_refunded') &&
    remainingRefundable > 0;

  const handleReconcile = async () => {
    setReconciling(true);
    setFeedback(null);
    try {
      const res = await invokeReconcilePayments(payment.id);
      if (!res.ok) {
        setFeedback({
          kind: 'err',
          text:
            typeof res.data.message === 'string'
              ? res.data.message
              : mapPaymentError(new Error(String(res.data.error ?? ''))),
        });
        return;
      }
      await refreshAll();
      setFeedback({
        kind: 'ok',
        text: 'Reconciliation check completed against gateway API and logged.',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapPaymentError(err) });
    } finally {
      setReconciling(false);
    }
  };

  const handleRefundSubmit = async () => {
    const numericAmount = Number(refundAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFeedback({ kind: 'err', text: 'Enter a valid refund amount greater than 0.' });
      return;
    }
    if (!refundReason.trim()) {
      setFeedback({ kind: 'err', text: 'Please provide a reason for this refund.' });
      return;
    }
    setRefundBusy(true);
    setFeedback(null);
    try {
      await recordAdminRefund({
        paymentId: payment.id,
        amount: numericAmount,
        reason: refundReason,
        gatewayRefundId: refundRef,
      });
      await refreshAll();
      setRefundOpen(false);
      setRefundAmount('');
      setRefundReason('');
      setRefundRef('');
      setFeedback({ kind: 'ok', text: 'Refund recorded and payment status updated.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapPaymentError(err) });
    } finally {
      setRefundBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div>
          <Link
            to={ROUTES.adminPayments}
            className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Payments</span>
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-gutter-sm">
            <h2 className="break-all font-mono text-title-lg font-semibold text-primary">
              {payment.transactionId}
            </h2>
            <Badge variant={paymentStatusBadgeVariant(payment.paymentStatus)}>
              {PAYMENT_STATUS_LABELS[payment.paymentStatus]}
            </Badge>
            <Badge variant="outline" className="uppercase">
              {payment.environment}
            </Badge>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            {PAYMENT_METHOD_LABELS[payment.gateway]} · Attempt #{payment.attemptNumber} · Order{' '}
            <Link
              to={adminOrderDetailPath(payment.orderId)}
              className="font-mono text-primary hover:underline"
            >
              #{payment.orderNumber}
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap gap-gutter-sm">
          {payment.gateway !== 'cod' && payment.paymentStatus !== 'paid' && (
            <Button
              type="button"
              variant="outline"
              disabled={reconciling}
              onClick={() => void handleReconcile()}
            >
              {reconciling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>Verify / Reconcile</span>
            </Button>
          )}
          {canRefund && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRefundAmount(remainingRefundable.toFixed(2));
                setRefundOpen(true);
              }}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              <span>Record Refund</span>
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={
            feedback.kind === 'ok'
              ? 'flex items-center gap-gutter-sm rounded-xl border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'flex items-center gap-gutter-sm rounded-xl border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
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

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <p className="font-label text-label-sm uppercase text-on-surface-variant">Amount</p>
          <p className="mt-1 font-mono text-title-lg font-semibold text-primary tabular-nums">
            {formatPrice(payment.amount)}
          </p>
          <p className="font-label text-label-sm text-on-surface-variant">{payment.currency}</p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <p className="font-label text-label-sm uppercase text-on-surface-variant">
            Gateway TrxID
          </p>
          <p className="mt-1 break-all font-mono text-label-md text-on-surface">
            {payment.gatewayTransactionId ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <p className="font-label text-label-sm uppercase text-on-surface-variant">Order Status</p>
          <p className="mt-1 font-title text-title-md text-on-surface">
            {payment.orderStatus ? ORDER_STATUS_LABELS[payment.orderStatus] : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <p className="font-label text-label-sm uppercase text-on-surface-variant">Refunded</p>
          <p className="mt-1 font-mono text-title-lg text-secondary tabular-nums">
            {formatPrice(refundedSoFar)}
          </p>
        </div>
      </div>

      {payment.failureReason && (
        <div className="rounded-xl border border-warning/30 bg-warning-container px-gutter-md py-gutter-sm font-label text-label-md text-warning">
          Last gateway note: <span className="font-mono">{payment.failureReason}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-gutter-lg xl:grid-cols-12">
        {/* Redacted Gateway Response */}
        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg xl:col-span-6">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <h3 className="font-headline text-headline-sm text-on-surface">
              Gateway Response (Redacted)
            </h3>
          </div>
          <p className="font-label text-label-sm text-on-surface-variant">
            Served through <code>get_admin_payment_gateway_response()</code> with secrets redacted
            and card numbers masked.
          </p>
          <pre className="max-h-72 overflow-auto rounded-lg border border-outline-variant bg-surface p-gutter-sm font-mono text-label-sm text-on-surface">
            {redactedQuery.isLoading
              ? 'Loading…'
              : redactedQuery.data
                ? JSON.stringify(redactedQuery.data, null, 2)
                : 'No gateway response payload recorded yet.'}
          </pre>
        </section>

        {/* Refund History */}
        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg xl:col-span-6">
          <div className="flex items-center gap-1.5">
            <RotateCcw className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <h3 className="font-headline text-headline-sm text-on-surface">Refund History</h3>
          </div>
          {payment.refunds.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No refunds recorded for this transaction.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {payment.refunds.map((rf) => (
                <li key={rf.id} className="flex items-start justify-between gap-2 py-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-on-surface">{rf.reason}</p>
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {rf.gatewayRefundId ? `Ref: ${rf.gatewayRefundId} · ` : ''}
                      {new Date(rf.createdAt).toLocaleString('en-BD')}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-mono-md text-error tabular-nums">
                      −{formatPrice(rf.amount)}
                    </p>
                    <Badge variant="outline" className="capitalize">
                      {rf.status}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Reconciliation Log */}
        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg xl:col-span-6">
          <div className="flex items-center gap-1.5">
            <RefreshCw className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <h3 className="font-headline text-headline-sm text-on-surface">Reconciliation Log</h3>
          </div>
          {payment.reconciliations.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No reconciliation runs recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {payment.reconciliations.map((rc) => (
                <li key={rc.id} className="py-gutter-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{rc.triggerSource}</Badge>
                    <span className="font-label text-label-sm text-on-surface">
                      {PAYMENT_STATUS_LABELS[rc.previousStatus]} →{' '}
                      <strong>{PAYMENT_STATUS_LABELS[rc.resolvedStatus]}</strong>
                    </span>
                    {rc.amountMatched === false && <Badge variant="error">Amount Mismatch</Badge>}
                    {rc.currencyMatched === false && (
                      <Badge variant="error">Currency Mismatch</Badge>
                    )}
                  </div>
                  {rc.note && (
                    <p className="mt-1 font-body text-label-md text-on-surface-variant">
                      {rc.note}
                    </p>
                  )}
                  <p className="font-label text-label-sm text-on-surface-variant/80">
                    {new Date(rc.createdAt).toLocaleString('en-BD')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Webhook Audit Trail */}
        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg xl:col-span-6">
          <div className="flex items-center gap-1.5">
            <Webhook className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <h3 className="font-headline text-headline-sm text-on-surface">Webhook Events</h3>
          </div>
          {payment.webhooks.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No webhook or return callbacks received yet.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {payment.webhooks.map((w) => (
                <li key={w.id} className="py-gutter-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all font-mono text-label-sm text-on-surface">
                      {w.eventId}
                    </span>
                    <Badge
                      variant={
                        w.processingStatus === 'processed'
                          ? 'success'
                          : w.processingStatus === 'failed'
                            ? 'error'
                            : 'outline'
                      }
                    >
                      {w.processingStatus}
                    </Badge>
                    {w.signatureValid === false && <Badge variant="error">Invalid Sig</Badge>}
                    {w.signatureValid === true && <Badge variant="success">Verified</Badge>}
                  </div>
                  {w.errorMessage && (
                    <p className="mt-1 font-mono text-label-sm text-error">{w.errorMessage}</p>
                  )}
                  <p className="font-label text-label-sm text-on-surface-variant/80">
                    {new Date(w.createdAt).toLocaleString('en-BD')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Record Refund Dialog */}
      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Refund</DialogTitle>
            <DialogDescription>
              Remaining refundable balance: <strong>{formatPrice(remainingRefundable)}</strong>.
              Trigger the actual refund inside the merchant portal first when applicable.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="refund-amount">Refund Amount (BDT) *</Label>
              <Input
                id="refund-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={remainingRefundable}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="refund-ref">Gateway Refund Ref (Optional)</Label>
              <Input
                id="refund-ref"
                value={refundRef}
                onChange={(e) => setRefundRef(e.target.value)}
                placeholder="e.g. REF-12345"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="refund-reason">Reason *</Label>
              <Textarea
                id="refund-reason"
                rows={2}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Customer returned damaged item…"
              />
            </div>
          </div>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setRefundOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={refundBusy} onClick={() => void handleRefundSubmit()}>
              {refundBusy ? 'Recording…' : 'Confirm Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
