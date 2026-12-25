import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Package,
  Trash2,
  User,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  addOrderInternalNote,
  adminUpdateOrderStatus,
  deleteOrderInternalNote,
  fetchOrderDetail,
  mapCheckoutError,
  ORDER_ALLOWED_TRANSITIONS,
  ORDER_STATUS_LABELS,
  orderStatusBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
  type OrderStatus,
  type PaymentStatus,
} from '@/services/checkout.service';

/**
 * Admin Order Detail, validated status transitions & staff-only internal notes (`/admin/orders/:id`).
 */
export function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [nextStatus, setNextStatus] = useState<OrderStatus | ''>('');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus | ''>('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNoteInput, setInternalNoteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const orderQuery = useQuery({
    queryKey: ['admin', 'order', id],
    queryFn: () => fetchOrderDetail(id ?? '', { includeInternalNotes: true }),
    enabled: Boolean(id),
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
    ]);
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
        description="That order does not exist or could not be loaded."
        action={
          <Button asChild>
            <Link to={ROUTES.adminOrders}>Back to Orders</Link>
          </Button>
        }
      />
    );
  }

  const allowedNext = ORDER_ALLOWED_TRANSITIONS[order.orderStatus];
  const effectiveStatus = nextStatus || order.orderStatus;
  const effectivePayment = nextPaymentStatus || order.paymentStatus;

  const handleUpdateStatus = async () => {
    if (busy) return;
    if (effectiveStatus === order.orderStatus && effectivePayment === order.paymentStatus) {
      setFeedback({ kind: 'err', text: 'Select a new order or payment status to save.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await adminUpdateOrderStatus({
        orderId: order.id,
        newStatus: effectiveStatus,
        paymentStatus: effectivePayment,
        note: statusNote,
      });
      await refreshAll();
      setNextStatus('');
      setNextPaymentStatus('');
      setStatusNote('');
      setFeedback({ kind: 'ok', text: 'Order status updated and logged to history.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapCheckoutError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleAddInternalNote = async () => {
    if (!user?.id || !internalNoteInput.trim() || noteBusy) return;
    setNoteBusy(true);
    setFeedback(null);
    try {
      await addOrderInternalNote(order.id, user.id, internalNoteInput);
      setInternalNoteInput('');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] });
      setFeedback({ kind: 'ok', text: 'Staff-only internal note saved.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapCheckoutError(err) });
    } finally {
      setNoteBusy(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await deleteOrderInternalNote(noteId);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapCheckoutError(err) });
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div>
          <Link
            to={ROUTES.adminOrders}
            className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Orders</span>
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-md">
              Order <span className="font-mono text-primary">#{order.orderNumber}</span>
            </h2>
            <Badge variant={orderStatusBadgeVariant(order.orderStatus)}>
              {ORDER_STATUS_LABELS[order.orderStatus]}
            </Badge>
            <Badge variant={paymentStatusBadgeVariant(order.paymentStatus)}>
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </Badge>
            <Badge variant="outline">
              Inventory:{' '}
              {order.inventoryCommitted
                ? 'Committed'
                : order.inventoryReleased
                  ? 'Released'
                  : 'Reserved'}
            </Badge>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Placed{' '}
            {new Date(order.createdAt).toLocaleString('en-BD', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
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

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
        {/* Left: Items, Financials & Internal Notes */}
        <div className="flex flex-col gap-gutter-lg xl:col-span-8">
          <section className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="mb-gutter-md font-headline text-headline-sm text-on-surface">
              Order Items &amp; Financial Summary
            </h3>
            <ul className="divide-y divide-outline-variant">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-gutter-md py-gutter-sm">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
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
                      {item.sku ? `SKU: ${item.sku} · ` : ''}Qty {item.quantity} ×{' '}
                      {formatPrice(item.unitPrice)}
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
            <dl className="mt-gutter-md flex flex-col gap-1.5 border-t border-outline-variant pt-gutter-md">
              <div className="flex justify-between font-body text-body-md text-on-surface-variant">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between font-body text-body-md text-success">
                  <dt>Discount ({order.couponCodeSnapshot})</dt>
                  <dd className="font-mono tabular-nums">−{formatPrice(order.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between font-body text-body-md text-on-surface-variant">
                <dt>
                  Shipping ({order.shippingZoneName ?? '—'} · {order.shippingMethodName ?? '—'})
                </dt>
                <dd className="font-mono tabular-nums">
                  {order.shippingAmount === 0 ? 'Free' : formatPrice(order.shippingAmount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-outline-variant pt-gutter-sm font-title text-title-lg font-semibold text-on-surface">
                <dt>Total ({PAYMENT_METHOD_LABELS[order.paymentMethod]})</dt>
                <dd className="font-mono text-primary tabular-nums">
                  {formatPrice(order.totalAmount)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Staff-Only Internal Notes */}
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h3 className="font-headline text-headline-sm text-on-surface">
                Internal Staff Notes
              </h3>
              <Badge variant="outline" className="ml-auto">
                Staff Only
              </Badge>
            </div>
            <p className="font-label text-label-sm text-on-surface-variant">
              Stored in RLS-protected <code>order_internal_notes</code> — strictly invisible to
              customers.
            </p>
            <div className="flex flex-col gap-gutter-xs">
              <Textarea
                rows={2}
                value={internalNoteInput}
                onChange={(e) => setInternalNoteInput(e.target.value)}
                placeholder="Add courier tracking details, call verification note, or packing comment…"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={noteBusy || !internalNoteInput.trim()}
                onClick={() => void handleAddInternalNote()}
                className="self-end"
              >
                {noteBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add Internal Note'}
              </Button>
            </div>
            {order.internalNotes.length > 0 && (
              <ul className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-md">
                {order.internalNotes.map((n) => (
                  <li
                    key={n.id}
                    className="flex items-start justify-between gap-2 rounded-lg bg-surface-container-low p-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-on-surface">{n.note}</p>
                      <p className="mt-0.5 font-label text-label-sm text-on-surface-variant">
                        {n.authorName} ·{' '}
                        {new Date(n.createdAt).toLocaleString('en-BD', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete internal note"
                      onClick={() => void handleDeleteNote(n.id)}
                      className="shrink-0 text-on-surface-variant hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Fulfillment Controls, Customer, Address & History */}
        <div className="flex flex-col gap-gutter-md xl:col-span-4">
          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-on-surface">Update Fulfillment</h3>
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="admin-order-status">Order Status</Label>
              <select
                id="admin-order-status"
                value={effectiveStatus}
                disabled={allowedNext.length === 0}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
              >
                <option value={order.orderStatus}>
                  {ORDER_STATUS_LABELS[order.orderStatus]} (Current)
                </option>
                {allowedNext.map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
              {allowedNext.length === 0 && (
                <p className="font-label text-label-sm text-on-surface-variant">
                  Terminal status — no further order transitions allowed.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="admin-payment-status">Payment Status</Label>
              <select
                id="admin-payment-status"
                value={effectivePayment}
                onChange={(e) => setNextPaymentStatus(e.target.value as PaymentStatus)}
                className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
              >
                {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((ps) => (
                  <option key={ps} value={ps}>
                    {PAYMENT_STATUS_LABELS[ps]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="admin-status-note">Customer-Visible History Note</Label>
              <Textarea
                id="admin-status-note"
                rows={2}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Dispatched via Pathao / Steadfast…"
              />
            </div>

            <Button type="button" disabled={busy} onClick={() => void handleUpdateStatus()}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating…</span>
                </>
              ) : (
                <span>Save Status Update</span>
              )}
            </Button>
          </section>

          <section className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h3 className="font-headline text-headline-sm text-on-surface">Customer</h3>
            </div>
            <p className="font-title text-title-md text-on-surface">
              {order.customerProfile?.fullName ?? order.shippingAddress?.fullName ?? '—'}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {order.customerProfile?.email ?? order.shippingAddress?.email ?? '—'}
            </p>
            <p className="font-mono text-label-md text-on-surface-variant">
              {order.customerProfile?.phone ?? order.shippingAddress?.phone ?? '—'}
            </p>
            {order.customerNote && (
              <p className="mt-2 rounded-lg bg-surface-container-low p-2 font-label text-label-sm text-on-surface-variant">
                Customer note: {order.customerNote}
              </p>
            )}
          </section>

          {order.shippingAddress && (
            <section className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" strokeWidth={1.75} />
                <h3 className="font-headline text-headline-sm text-on-surface">Shipping Address</h3>
              </div>
              <p className="font-medium text-on-surface">{order.shippingAddress.fullName}</p>
              <p className="font-mono text-label-md text-on-surface-variant">
                {order.shippingAddress.phone}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                {order.shippingAddress.addressLine}
                {order.shippingAddress.area ? `, ${order.shippingAddress.area}` : ''}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                {order.shippingAddress.city}, {order.shippingAddress.district}
                {order.shippingAddress.division ? `, ${order.shippingAddress.division}` : ''}
                {order.shippingAddress.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}
              </p>
              {order.shippingAddress.deliveryInstructions && (
                <p className="font-label text-label-sm text-on-surface-variant">
                  Instructions: {order.shippingAddress.deliveryInstructions}
                </p>
              )}
            </section>
          )}

          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h3 className="font-headline text-headline-sm text-on-surface">Status History</h3>
            </div>
            <ol className="flex flex-col gap-gutter-sm">
              {order.history.map((h) => (
                <li key={h.id} className="border-l-2 border-primary/40 pl-3">
                  <p className="font-label text-label-md font-medium text-on-surface">
                    {h.oldStatus ? `${ORDER_STATUS_LABELS[h.oldStatus]} → ` : ''}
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
    </div>
  );
}
