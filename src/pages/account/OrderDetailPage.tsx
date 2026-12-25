import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { cn, formatPrice } from '@/lib/utils';
import {
  cancelOwnOrder,
  fetchOrderDetail,
  mapCheckoutError,
  ORDER_STATUS_LABELS,
  ORDER_TRACKING_STEPS,
  orderStatusBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
} from '@/services/checkout.service';
import {
  fetchCustomerPaymentStatus,
  invokeCreatePayment,
  isOnlineGatewayCode,
} from '@/services/payments/payment.service';
import { useCartStore } from '@/stores';

/**
 * Customer Order Details & Tracking (`/account/orders/:id`).
 * Strictly scoped to the authenticated customer via Supabase RLS (`orders_select_own_or_staff`).
 */
export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const refreshServerCart = useCartStore((s) => s.refreshServerCart);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [payRetryBusy, setPayRetryBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const orderQuery = useQuery({
    queryKey: ['account', 'order', id],
    queryFn: () => fetchOrderDetail(id ?? ''),
    enabled: Boolean(id),
  });

  const paymentStatusQuery = useQuery({
    queryKey: ['account', 'order', id, 'payment'],
    queryFn: () => fetchCustomerPaymentStatus({ orderId: id ?? '' }),
    enabled: Boolean(id),
  });

  const handleRetryOnlinePayment = async (gateway: string) => {
    if (!id || !isOnlineGatewayCode(gateway) || payRetryBusy) return;
    setPayRetryBusy(true);
    setFeedback(null);
    try {
      const key =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `retry-${Date.now()}`;
      const res = await invokeCreatePayment(id, gateway, key);
      if (res.ok && res.redirectUrl) {
        window.location.assign(res.redirectUrl);
        return;
      }
      if (!res.ok) {
        setFeedback({ kind: 'err', text: res.message });
      }
    } finally {
      setPayRetryBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!id || cancelBusy) return;
    setCancelBusy(true);
    setFeedback(null);
    try {
      await cancelOwnOrder(id, cancelReason);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['account', 'order', id] }),
        queryClient.invalidateQueries({ queryKey: ['account', 'orders', user?.id ?? ''] }),
        refreshServerCart(),
      ]);
      setCancelOpen(false);
      setCancelReason('');
      setFeedback({
        kind: 'ok',
        text: 'Your order has been cancelled and reserved stock has been released.',
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapCheckoutError(err) });
      setCancelOpen(false);
    } finally {
      setCancelBusy(false);
    }
  };

  if (orderQuery.isLoading) {
    return <LoadingState label="Loading order details…" />;
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <EmptyState
        icon={<Package className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
        title="Order Not Found"
        description="We couldn't find this order on your account, or you don't have permission to view it."
        action={
          <Button asChild>
            <Link to={ROUTES.orders}>Back to My Orders</Link>
          </Button>
        }
      />
    );
  }

  const isTerminalNegative = order.orderStatus === 'cancelled' || order.orderStatus === 'returned';
  const currentStepIdx = ORDER_TRACKING_STEPS.indexOf(order.orderStatus);
  const canCancel = order.orderStatus === 'pending' || order.orderStatus === 'confirmed';

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <Link
            to={ROUTES.orders}
            className="inline-flex w-fit items-center gap-1 font-label text-label-md text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to My Orders</span>
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
              Order <span className="font-mono text-primary">#{order.orderNumber}</span>
            </h1>
            <Badge variant={orderStatusBadgeVariant(order.orderStatus)}>
              {ORDER_STATUS_LABELS[order.orderStatus]}
            </Badge>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleString('en-BD', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        {canCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setCancelOpen(true)}
            className="border-error/40 text-error hover:bg-error-container hover:text-error"
          >
            <XCircle className="h-4 w-4" strokeWidth={1.75} />
            <span>Cancel Order</span>
          </Button>
        )}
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
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tracking Progress */}
      <section className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
        <div className="mb-gutter-md flex items-center gap-gutter-xs">
          <Truck className="h-5 w-5 text-primary" strokeWidth={1.5} />
          <h2 className="font-headline text-headline-sm text-on-surface">Order Tracking</h2>
        </div>

        {isTerminalNegative ? (
          <div className="flex items-center gap-gutter-sm rounded-lg border border-error/30 bg-error-container p-gutter-md text-on-error-container">
            <XCircle className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            <div>
              <p className="font-title text-title-md">
                This order has been {ORDER_STATUS_LABELS[order.orderStatus].toLowerCase()}.
              </p>
              <p className="font-body text-body-md">
                Any reserved stock has been released back to our catalog.
              </p>
            </div>
          </div>
        ) : (
          <ol className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4 lg:grid-cols-7">
            {ORDER_TRACKING_STEPS.map((st, idx) => {
              const done = currentStepIdx >= idx;
              const current = currentStepIdx === idx;
              return (
                <li
                  key={st}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-center',
                    current
                      ? 'border-primary bg-surface-container-low/70'
                      : done
                        ? 'border-success/40 bg-success-container/40'
                        : 'border-outline-variant bg-surface'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-label-sm',
                      current
                        ? 'bg-primary text-on-primary'
                        : done
                          ? 'bg-success text-on-success'
                          : 'bg-surface-container text-on-surface-variant'
                    )}
                  >
                    {done && !current ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span
                    className={cn(
                      'font-label text-label-sm leading-tight',
                      current
                        ? 'font-semibold text-primary'
                        : done
                          ? 'text-success'
                          : 'text-on-surface-variant'
                    )}
                  >
                    {ORDER_STATUS_LABELS[st]}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Items + Financial Breakdown */}
      <div className="grid grid-cols-1 gap-gutter-lg xl:grid-cols-12">
        <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg xl:col-span-8">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Ordered Items ({order.items.reduce((sum, i) => sum + i.quantity, 0)})
          </h2>
          <ul className="divide-y divide-outline-variant">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-gutter-md py-gutter-sm">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                  <ProductImage
                    src={item.imageUrl ?? ''}
                    alt={item.productName}
                    aspect="square"
                    zoomOnHover={false}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-title text-title-md text-on-surface">{item.productName}</p>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {item.sku ? `SKU: ${item.sku} · ` : ''}
                    Qty {item.quantity} × {formatPrice(item.unitPrice)}
                    {item.variantSnapshot?.variant_name
                      ? ` · ${item.variantSnapshot.variant_name}`
                      : ''}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-mono-md font-medium text-primary tabular-nums">
                  {formatPrice(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="flex flex-col gap-1.5 border-t border-outline-variant pt-gutter-md">
            <div className="flex justify-between font-body text-body-md text-on-surface-variant">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatPrice(order.subtotal)}</dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between font-body text-body-md text-success">
                <dt>
                  Coupon Discount
                  {order.couponCodeSnapshot ? ` (${order.couponCodeSnapshot})` : ''}
                </dt>
                <dd className="font-mono tabular-nums">−{formatPrice(order.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between font-body text-body-md text-on-surface-variant">
              <dt>Shipping ({order.shippingZoneName ?? 'Standard'})</dt>
              <dd className="font-mono tabular-nums">
                {order.shippingAmount === 0 ? 'Free' : formatPrice(order.shippingAmount)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-outline-variant pt-gutter-sm font-title text-title-lg font-semibold text-on-surface">
              <dt>Total Payable</dt>
              <dd className="font-mono text-primary tabular-nums">
                {formatPrice(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Address, Payment & Timeline */}
        <div className="flex flex-col gap-gutter-md xl:col-span-4">
          {order.shippingAddress && (
            <section className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" strokeWidth={1.75} />
                <h2 className="font-headline text-headline-sm text-on-surface">Delivery Address</h2>
              </div>
              <p className="font-title text-title-md text-on-surface">
                {order.shippingAddress.fullName}
              </p>
              <p className="font-mono text-label-md text-on-surface-variant">
                {order.shippingAddress.phone}
              </p>
              {order.shippingAddress.email && (
                <p className="font-body text-body-md text-on-surface-variant">
                  {order.shippingAddress.email}
                </p>
              )}
              <p className="font-body text-body-md text-on-surface-variant">
                {order.shippingAddress.addressLine}
                {order.shippingAddress.area ? `, ${order.shippingAddress.area}` : ''}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                {order.shippingAddress.city}, {order.shippingAddress.district}
                {order.shippingAddress.division ? `, ${order.shippingAddress.division}` : ''}
                {order.shippingAddress.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}
              </p>
              {order.shippingMethodName && (
                <p className="pt-1 font-label text-label-md text-primary">
                  {order.shippingMethodName}
                  {order.shippingEstimatedDays ? ` · ${order.shippingEstimatedDays}` : ''}
                </p>
              )}
              {order.shippingAddress.deliveryInstructions && (
                <p className="rounded-lg bg-surface-container-low p-2 font-label text-label-sm text-on-surface-variant">
                  Instructions: {order.shippingAddress.deliveryInstructions}
                </p>
              )}
            </section>
          )}

          <section className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h2 className="font-headline text-headline-sm text-on-surface">Payment</h2>
            </div>
            <p className="font-title text-title-md text-on-surface">
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </p>
            <div>
              <Badge variant={paymentStatusBadgeVariant(order.paymentStatus)}>
                {PAYMENT_STATUS_LABELS[order.paymentStatus]}
              </Badge>
            </div>
            {paymentStatusQuery.data?.transactionId && (
              <p className="break-all font-mono text-label-sm text-on-surface-variant">
                Ref: {paymentStatusQuery.data.transactionId}
              </p>
            )}
            {paymentStatusQuery.data?.gatewayTransactionId && (
              <p className="break-all font-mono text-label-sm text-success">
                TrxID: {paymentStatusQuery.data.gatewayTransactionId}
              </p>
            )}
            {isOnlineGatewayCode(order.paymentMethod) &&
              ['pending', 'failed', 'cancelled'].includes(order.paymentStatus) &&
              !isTerminalNegative && (
                <Button
                  type="button"
                  size="sm"
                  disabled={payRetryBusy}
                  onClick={() => void handleRetryOnlinePayment(order.paymentMethod)}
                  className="mt-2 w-full"
                >
                  {payRetryBusy ? 'Connecting…' : 'Pay Now / Retry Payment'}
                </Button>
              )}
            {order.customerNote && (
              <p className="pt-2 font-label text-label-sm text-on-surface-variant">
                Your note: {order.customerNote}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h2 className="font-headline text-headline-sm text-on-surface">Status History</h2>
            </div>
            <ol className="flex flex-col gap-gutter-sm">
              {order.history.map((h) => (
                <li key={h.id} className="border-l-2 border-primary/40 pl-3">
                  <p className="font-label text-label-md font-medium text-on-surface">
                    {ORDER_STATUS_LABELS[h.newStatus]}
                  </p>
                  {h.note && (
                    <p className="font-body text-label-md text-on-surface-variant">{h.note}</p>
                  )}
                  <p className="font-label text-label-sm text-on-surface-variant/80">
                    {new Date(h.createdAt).toLocaleString('en-BD', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Order #{order.orderNumber}?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Reserved stock will be returned immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-gutter-xs">
            <Label htmlFor="cancel-reason">Reason (Optional)</Label>
            <Textarea
              id="cancel-reason"
              rows={2}
              maxLength={300}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ordered by mistake, changed delivery address…"
            />
          </div>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setCancelOpen(false)}>
              Keep Order
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelBusy}
              onClick={() => void handleCancelOrder()}
            >
              {cancelBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  <span>Cancelling…</span>
                </>
              ) : (
                <span>Confirm Cancellation</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
