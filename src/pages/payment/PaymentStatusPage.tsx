import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { orderDetailPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
} from '@/services/checkout.service';
import { verifyAndLoadPaymentStatus } from '@/services/payments/payment-verification.service';
import {
  invokeCreatePayment,
  isOnlineGatewayCode,
  type OnlineGatewayCode,
} from '@/services/payments/payment.service';
import { useCartStore } from '@/stores';

export type PaymentPageVariant = 'success' | 'failed' | 'cancelled' | 'pending';

export interface PaymentStatusPageProps {
  variant: PaymentPageVariant;
}

/**
 * Payment return/status page (`/payment/success`, `/failed`, `/cancelled`, `/pending`).
 * SECURITY: Never trusts the route path or query string as proof of payment.
 * Always resolves authoritative status from Supabase (`get_customer_payment_status` + `verify-payment`).
 */
export function PaymentStatusPage({ variant }: PaymentStatusPageProps) {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const refreshServerCart = useCartStore((s) => s.refreshServerCart);

  const tranId =
    searchParams.get('tran_id') ||
    searchParams.get('mer_txnid') ||
    searchParams.get('merchantInvoiceNumber') ||
    null;
  const orderId = searchParams.get('order_id') || searchParams.get('opt_a') || null;
  const valId = searchParams.get('val_id') || null;
  const paymentID = searchParams.get('paymentID') || null;
  const paymentRefId = searchParams.get('payment_ref_id') || null;

  const [retryBusy, setRetryBusy] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const statusQuery = useQuery({
    queryKey: ['payment', 'status', tranId, orderId, valId, paymentID, paymentRefId],
    queryFn: () =>
      verifyAndLoadPaymentStatus({
        transactionId: tranId,
        orderId,
        valId,
        paymentID,
        paymentRefId,
        attemptVerify: Boolean(valId || paymentID || paymentRefId),
      }),
    enabled: Boolean(tranId || orderId),
    staleTime: 0,
  });

  const statusData = statusQuery.data;

  // Refresh cart & orders whenever authoritative backend confirms payment is paid
  useEffect(() => {
    if (statusData?.paymentStatus === 'paid') {
      void refreshServerCart();
      void queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
    }
  }, [statusData?.paymentStatus, refreshServerCart, queryClient]);

  // Derive the TRUE display state strictly from DB (never from the URL route alone!)
  const hasLookup = Boolean(tranId || orderId);
  const isVerifiedPaid = Boolean(statusData?.found && statusData.paymentStatus === 'paid');
  const urlClaimsSuccessButUnverified = variant === 'success' && !isVerifiedPaid;

  const effectiveState: PaymentPageVariant = statusData?.found
    ? statusData.paymentStatus === 'paid'
      ? 'success'
      : statusData.paymentStatus === 'failed'
        ? 'failed'
        : statusData.paymentStatus === 'cancelled'
          ? 'cancelled'
          : 'pending'
    : variant === 'success'
      ? 'pending'
      : variant;

  const handleRetryPayment = async () => {
    if (!statusData?.orderId || !statusData.gateway || !isOnlineGatewayCode(statusData.gateway)) {
      return;
    }
    setRetryBusy(true);
    setRetryError(null);
    try {
      const key =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `retry-${Date.now()}`;
      const res = await invokeCreatePayment(
        statusData.orderId,
        statusData.gateway as OnlineGatewayCode,
        key
      );
      if (res.ok && res.redirectUrl) {
        window.location.assign(res.redirectUrl);
        return;
      }
      if (!res.ok) {
        setRetryError(res.message);
      }
    } finally {
      setRetryBusy(false);
    }
  };

  if (hasLookup && statusQuery.isLoading) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container className="max-w-3xl">
          <LoadingState label="Verifying your payment status with our server…" />
        </Container>
      </SectionWrapper>
    );
  }

  const iconBg =
    effectiveState === 'success'
      ? 'bg-success-container text-success'
      : effectiveState === 'failed'
        ? 'bg-error-container text-error'
        : effectiveState === 'cancelled'
          ? 'bg-surface-container text-secondary'
          : 'bg-warning-container text-warning';

  const heading =
    effectiveState === 'success'
      ? 'Payment Verified & Confirmed!'
      : effectiveState === 'failed'
        ? 'Payment Could Not Be Completed'
        : effectiveState === 'cancelled'
          ? 'Payment Was Cancelled'
          : 'Payment Pending Verification';

  const subtitle =
    effectiveState === 'success'
      ? 'Thank you for shopping with Aesthetic Accessory. Your payment has been verified securely by our server.'
      : effectiveState === 'failed'
        ? 'Your payment was not completed and no order was marked paid. You can retry payment safely or contact support.'
        : effectiveState === 'cancelled'
          ? 'You cancelled the payment session before completion. Your order items remain reserved briefly so you can retry.'
          : 'We have not received verified confirmation from the payment gateway yet. Please re-check your status below.';

  const badgeText =
    effectiveState === 'success'
      ? 'Verified Paid'
      : effectiveState === 'failed'
        ? 'Payment Failed'
        : effectiveState === 'cancelled'
          ? 'Cancelled'
          : 'Awaiting Verification';

  return (
    <SectionWrapper surface="default" spacing="lg">
      <Container className="flex max-w-3xl flex-col gap-gutter-lg">
        {urlClaimsSuccessButUnverified && (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm rounded-xl border border-warning/40 bg-warning-container px-gutter-md py-gutter-sm text-warning"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
            <div className="font-label text-label-md">
              <p className="font-semibold">Payment Not Verified Yet</p>
              <p className="font-body text-body-md">
                For your security, we never confirm payments from URL parameters alone. The status
                shown below comes directly from our verified database record.
              </p>
            </div>
          </div>
        )}

        <section className="flex flex-col items-center gap-gutter-md rounded-2xl border border-outline-variant bg-surface-bright p-gutter-xl text-center">
          <div
            aria-hidden="true"
            className={`flex h-24 w-24 items-center justify-center rounded-full border border-outline-variant ${iconBg}`}
          >
            {effectiveState === 'success' ? (
              <CheckCircle2 className="h-12 w-12" strokeWidth={1.75} />
            ) : effectiveState === 'failed' ? (
              <XCircle className="h-12 w-12" strokeWidth={1.75} />
            ) : effectiveState === 'cancelled' ? (
              <AlertCircle className="h-12 w-12" strokeWidth={1.75} />
            ) : (
              <Clock className="h-12 w-12" strokeWidth={1.75} />
            )}
          </div>

          <Badge
            variant={
              effectiveState === 'success'
                ? 'success'
                : effectiveState === 'failed'
                  ? 'error'
                  : effectiveState === 'pending'
                    ? 'warning'
                    : 'outline'
            }
          >
            {badgeText}
          </Badge>

          <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            {heading}
          </h1>
          <p className="max-w-xl font-body text-body-md text-on-surface-variant">{subtitle}</p>

          {retryError && (
            <div
              role="alert"
              className="w-full rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-error-container"
            >
              {retryError}
            </div>
          )}

          {statusData?.found ? (
            <dl className="grid w-full grid-cols-1 gap-gutter-sm rounded-xl border border-outline-variant bg-surface p-gutter-md text-left sm:grid-cols-2">
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Order Number
                </dt>
                <dd className="mt-0.5 font-mono text-mono-md font-medium text-primary">
                  #{statusData.orderNumber}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Amount ({statusData.currency})
                </dt>
                <dd className="mt-0.5 font-mono text-mono-md font-medium text-on-surface tabular-nums">
                  {formatPrice(statusData.amount)}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Gateway &amp; Environment
                </dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-label text-label-md text-on-surface">
                  <CreditCard className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {statusData.gateway ? PAYMENT_METHOD_LABELS[statusData.gateway] : '—'}
                  </span>
                  <Badge variant="outline" className="uppercase">
                    {statusData.environment}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Verified Status
                </dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      statusData.paymentStatus
                        ? paymentStatusBadgeVariant(statusData.paymentStatus)
                        : 'outline'
                    }
                  >
                    {statusData.paymentStatus
                      ? PAYMENT_STATUS_LABELS[statusData.paymentStatus]
                      : 'Pending'}
                  </Badge>
                  {statusData.orderStatus && (
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Order: {ORDER_STATUS_LABELS[statusData.orderStatus]}
                    </span>
                  )}
                </dd>
              </div>
              {statusData.transactionId && (
                <div className="sm:col-span-2">
                  <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    Transaction Reference
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-label-md text-on-surface">
                    {statusData.transactionId}
                  </dd>
                </div>
              )}
              {statusData.gatewayTransactionId && (
                <div className="sm:col-span-2">
                  <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    Gateway TrxID
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-label-md text-on-surface">
                    {statusData.gatewayTransactionId}
                  </dd>
                </div>
              )}
              {statusData.failureReason && !isVerifiedPaid && (
                <div className="sm:col-span-2">
                  <dt className="font-label text-label-sm uppercase tracking-wider text-error">
                    Status Note
                  </dt>
                  <dd className="mt-0.5 font-body text-body-md text-on-surface-variant">
                    {statusData.failureReason}
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <div className="w-full rounded-xl border border-outline-variant bg-surface p-gutter-md font-body text-body-md text-on-surface-variant">
              No matching payment record was found on your account for this link. Check{' '}
              <Link to={ROUTES.orders} className="font-medium text-primary hover:underline">
                My Orders
              </Link>{' '}
              for your verified order history.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
            {statusData?.found &&
              !isVerifiedPaid &&
              statusData.gateway &&
              isOnlineGatewayCode(statusData.gateway) &&
              statusData.orderStatus !== 'cancelled' && (
                <Button
                  type="button"
                  size="lg"
                  disabled={retryBusy}
                  onClick={() => void handleRetryPayment()}
                >
                  {retryBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Connecting…</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                      <span>Retry Payment</span>
                    </>
                  )}
                </Button>
              )}

            {hasLookup && !isVerifiedPaid && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={statusQuery.isFetching}
                onClick={() => void statusQuery.refetch()}
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Check Status Again</span>
              </Button>
            )}

            {statusData?.orderId && (
              <Button asChild variant={isVerifiedPaid ? 'default' : 'outline'} size="lg">
                <Link to={orderDetailPath(statusData.orderId)}>
                  <span>View Order Details</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Button>
            )}

            <Button asChild variant="outline" size="lg">
              <Link to={ROUTES.products}>Continue Shopping</Link>
            </Button>
          </div>

          <div className="flex items-center gap-1.5 pt-gutter-xs font-label text-label-sm text-on-surface-variant">
            <ShieldCheck className="h-4 w-4 text-secondary" strokeWidth={1.5} />
            <span>
              Every payment status is verified server-side against PostgreSQL &amp; gateway APIs.
            </span>
          </div>
        </section>
      </Container>
    </SectionWrapper>
  );
}
