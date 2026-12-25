import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, MapPin, Package, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { orderDetailPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  fetchOrderDetail,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@/services/checkout.service';

/**
 * Order Confirmation page matching Stitch `order_confirmation/code.html`.
 * Reads the persisted order snapshot directly from Supabase (RLS owner-only).
 */
export function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();

  const orderQuery = useQuery({
    queryKey: ['account', 'order', id],
    queryFn: () => fetchOrderDetail(id ?? ''),
    enabled: Boolean(id),
  });

  if (orderQuery.isLoading) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <LoadingState label="Loading your order confirmation…" />
        </Container>
      </SectionWrapper>
    );
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <EmptyState
            icon={<Package className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
            title="Order Not Found"
            description="We couldn't find that order on your account."
            action={
              <Button asChild>
                <Link to={ROUTES.orders}>View My Orders</Link>
              </Button>
            }
          />
        </Container>
      </SectionWrapper>
    );
  }

  return (
    <>
      <section className="border-b border-outline-variant bg-surface-container-low">
        <Container className="flex max-w-4xl flex-col items-center gap-gutter-md py-section-sm text-center">
          <div
            aria-hidden="true"
            className="flex h-24 w-24 items-center justify-center rounded-full border border-outline-variant bg-surface-bright shadow-sm"
          >
            <svg viewBox="0 0 88 88" className="h-16 w-16" fill="none">
              <circle cx="44" cy="44" r="30" fill="#FCEAF0" stroke="#9D3C60" strokeWidth="2.5" />
              <circle cx="44" cy="44" r="22" fill="#F8D7E3" />
              <path
                d="M34 44.5L41 51.5L55 36.5"
                stroke="#9D3C60"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="71" cy="20" r="2.5" fill="#C58B85" />
              <circle cx="17" cy="25" r="2" fill="#9D3C60" />
            </svg>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-bright px-gutter-md py-gutter-xs font-label text-label-md text-success">
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Order Confirmed</span>
          </span>

          <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            Your Order Has Been Placed!
          </h1>
          <p className="max-w-xl font-body text-body-lg text-secondary">
            Thank you for shopping with Aesthetic Accessory. Your order number is{' '}
            <strong className="font-mono text-primary">#{order.orderNumber}</strong>.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
            <Button asChild size="lg">
              <Link to={orderDetailPath(order.id)}>
                <Truck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>View Order Details</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to={ROUTES.products}>
                <span>Continue Shopping</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <SectionWrapper surface="default" spacing="lg">
        <Container className="flex max-w-4xl flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
              <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Order Number
              </p>
              <p className="mt-1 font-mono text-mono-md font-medium text-primary">
                #{order.orderNumber}
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
              <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Status
              </p>
              <div className="mt-1">
                <Badge variant="default">{ORDER_STATUS_LABELS[order.orderStatus]}</Badge>
              </div>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
              <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Payment
              </p>
              <p className="mt-1 font-label text-label-md text-on-surface">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <p className="font-label text-label-sm text-on-surface-variant">
                {PAYMENT_STATUS_LABELS[order.paymentStatus]}
              </p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
              <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Total Amount
              </p>
              <p className="mt-1 font-mono text-title-md font-semibold text-primary tabular-nums">
                {formatPrice(order.totalAmount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-12">
            <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg md:col-span-7">
              <h2 className="font-headline text-headline-sm text-on-surface">Items Ordered</h2>
              <ul className="divide-y divide-outline-variant">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-gutter-sm py-gutter-sm">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                      <ProductImage
                        src={item.imageUrl ?? ''}
                        alt={item.productName}
                        aspect="square"
                        zoomOnHover={false}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-title text-body-md font-medium text-on-surface">
                        {item.productName}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        Qty {item.quantity} × {formatPrice(item.unitPrice)}
                        {item.variantSnapshot?.variant_name
                          ? ` · ${item.variantSnapshot.variant_name}`
                          : ''}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-mono-md text-on-surface tabular-nums">
                      {formatPrice(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="flex flex-col gap-1 border-t border-outline-variant pt-gutter-sm">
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
                  <dt>Shipping</dt>
                  <dd className="font-mono tabular-nums">
                    {order.shippingAmount === 0 ? 'Free' : formatPrice(order.shippingAmount)}
                  </dd>
                </div>
                <div className="flex justify-between pt-1 font-title text-title-md font-semibold text-on-surface">
                  <dt>Total</dt>
                  <dd className="font-mono text-primary tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </dd>
                </div>
              </dl>
            </div>

            {order.shippingAddress && (
              <div className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg md:col-span-5">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" strokeWidth={1.75} />
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Delivery Address
                  </h2>
                </div>
                <div className="space-y-1 font-body text-body-md text-on-surface-variant">
                  <p className="font-medium text-on-surface">{order.shippingAddress.fullName}</p>
                  <p className="font-mono text-label-md">{order.shippingAddress.phone}</p>
                  {order.shippingAddress.email && <p>{order.shippingAddress.email}</p>}
                  <p>
                    {order.shippingAddress.addressLine}
                    {order.shippingAddress.area ? `, ${order.shippingAddress.area}` : ''}
                  </p>
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.district}
                    {order.shippingAddress.division ? `, ${order.shippingAddress.division}` : ''}
                    {order.shippingAddress.postalCode
                      ? ` - ${order.shippingAddress.postalCode}`
                      : ''}
                  </p>
                  {order.shippingZoneName && (
                    <p className="pt-2 font-label text-label-md text-primary">
                      {order.shippingZoneName} · {order.shippingMethodName ?? 'Standard'}
                      {order.shippingEstimatedDays ? ` (${order.shippingEstimatedDays})` : ''}
                    </p>
                  )}
                  {order.shippingAddress.deliveryInstructions && (
                    <p className="pt-2 font-label text-label-sm">
                      Note: {order.shippingAddress.deliveryInstructions}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </Container>
      </SectionWrapper>
    </>
  );
}
