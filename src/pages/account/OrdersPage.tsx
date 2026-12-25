import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { orderDetailPath, ROUTES } from '@/lib/constants';
import { cn, formatPrice } from '@/lib/utils';
import {
  fetchMyOrders,
  ORDER_STATUS_LABELS,
  orderStatusBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
} from '@/services/checkout.service';

const ORDER_FILTERS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

/**
 * Customer Orders page reproducing Stitch `my_orders/code.html` and
 * `no_orders_yet/code.html` backed by live Supabase RLS queries.
 */
export function OrdersPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const userId = user?.id ?? '';

  const ordersQuery = useQuery({
    queryKey: ['account', 'orders', userId],
    queryFn: () => fetchMyOrders(userId),
    enabled: Boolean(userId),
  });

  const allOrders = ordersQuery.data ?? [];
  const orders =
    statusFilter === 'all' ? allOrders : allOrders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <span className="font-label text-label-md uppercase tracking-widest text-secondary">
          Order History
        </span>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
          My Orders
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Track deliveries, review purchased accessories, and inspect your receipts.
        </p>
      </div>

      {allOrders.length > 0 && (
        <div className="flex flex-wrap gap-gutter-xs">
          {ORDER_FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer',
                statusFilter === tab.key
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:text-primary'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {ordersQuery.isLoading ? (
        <LoadingState label="Loading your orders…" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title={
            allOrders.length === 0
              ? "You Haven't Placed Any Orders Yet"
              : 'No Orders Match This Status'
          }
          description={
            allOrders.length === 0
              ? 'Once you place an order through checkout, you can track its delivery and view full details right here.'
              : 'Try switching to All Orders to see every order on your account.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-gutter-sm">
              {allOrders.length > 0 && (
                <Button type="button" variant="outline" onClick={() => setStatusFilter('all')}>
                  Show All Orders
                </Button>
              )}
              <Button asChild>
                <Link to={ROUTES.products}>Continue Shopping</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-bright">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface">
                  Order
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface">
                  Date
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface">
                  Payment
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface">
                  Total
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface">
                  Status
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-on-surface text-right">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-surface-container-low/40">
                  <td className="px-gutter-lg py-gutter-md">
                    <Link
                      to={orderDetailPath(order.id)}
                      className="font-mono text-label-lg text-primary hover:underline"
                    >
                      #{order.orderNumber}
                    </Link>
                    <p className="font-label text-label-md text-on-surface-variant">
                      {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                      {order.district ? ` · ${order.district}` : ''}
                    </p>
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">
                    {new Date(order.createdAt).toLocaleDateString('en-BD', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <p className="font-label text-label-md text-on-surface">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </p>
                    <Badge
                      variant={paymentStatusBadgeVariant(order.paymentStatus)}
                      className="mt-1"
                    >
                      {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </Badge>
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-primary tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <Badge variant={orderStatusBadgeVariant(order.orderStatus)}>
                      {ORDER_STATUS_LABELS[order.orderStatus]}
                    </Badge>
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link to={orderDetailPath(order.id)}>
                        <span>View</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
