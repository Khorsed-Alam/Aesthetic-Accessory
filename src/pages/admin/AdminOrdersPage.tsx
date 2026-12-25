import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  Search,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { adminOrderDetailPath } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  fetchAdminOrderKpis,
  fetchAdminOrders,
  ORDER_STATUS_LABELS,
  orderStatusBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
  type AdminOrderQueryParams,
  type OrderStatus,
  type PaymentStatus,
} from '@/services/checkout.service';

const PAGE_SIZE = 12;

/**
 * Admin Order Management list & KPI dashboard (`/admin/orders`).
 * Protected by `<AdminRoute />` + PostgreSQL RLS (`is_admin_or_staff()`).
 */
export function AdminOrdersPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus | 'all'>('all');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<NonNullable<AdminOrderQueryParams['sortBy']>>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const kpisQuery = useQuery({
    queryKey: ['admin', 'orders', 'kpis'],
    queryFn: fetchAdminOrderKpis,
  });

  const queryParams: AdminOrderQueryParams = {
    search: debouncedSearch || undefined,
    orderStatus,
    paymentStatus,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    page,
    pageSize: PAGE_SIZE,
  };

  const listQuery = useQuery({
    queryKey: ['admin', 'orders', 'list', queryParams],
    queryFn: () => fetchAdminOrders(queryParams),
    placeholderData: (prev) => prev,
  });

  const hasFilters =
    Boolean(debouncedSearch) ||
    orderStatus !== 'all' ||
    paymentStatus !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setOrderStatus('all');
    setPaymentStatus('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
    setPage(1);
  };

  const kpis = kpisQuery.data;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-md text-on-surface">Order Management</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Search orders, verify statuses, manage fulfillment transitions, and record internal notes.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <ShoppingBag className="h-3.5 w-3.5 text-primary" />
            <span>Total</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.totalOrders ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <Clock className="h-3.5 w-3.5 text-warning" />
            <span>Pending</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.pending ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <Package className="h-3.5 w-3.5 text-secondary" />
            <span>Processing</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.processing ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <Truck className="h-3.5 w-3.5 text-primary" />
            <span>Shipped</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.shipped ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            <span>Delivered</span>
          </div>
          <p className="mt-1 font-mono text-headline-sm text-on-surface tabular-nums">
            {kpis?.delivered ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <p className="font-label text-label-sm text-on-surface-variant">Gross Sales</p>
          <p className="mt-1 truncate font-mono text-title-lg font-semibold text-primary tabular-nums">
            {kpis ? formatPrice(kpis.revenue) : '—'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-md md:grid-cols-2 xl:grid-cols-6">
        <div className="relative xl:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
            strokeWidth={1.75}
          />
          <Input
            aria-label="Search order number"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search order # (e.g. AA-2026)…"
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by order status"
          value={orderStatus}
          onChange={(e) => {
            setOrderStatus(e.target.value as OrderStatus | 'all');
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
        >
          <option value="all">All Statuses</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by payment status"
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value as PaymentStatus | 'all');
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
        >
          <option value="all">All Payments</option>
          {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((ps) => (
            <option key={ps} value={ps}>
              {PAYMENT_STATUS_LABELS[ps]}
            </option>
          ))}
        </select>
        <Input
          type="date"
          aria-label="Date from"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex gap-gutter-xs">
          <Input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="flex-1"
          />
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Clear filters"
              onClick={clearFilters}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {listQuery.isLoading ? (
        <LoadingState label="Loading orders…" />
      ) : listQuery.isError ? (
        <ErrorState
          title="Could Not Load Orders"
          description="Verify your staff session and try again."
          onRetry={() => void listQuery.refetch()}
        />
      ) : (listQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title={hasFilters ? 'No Orders Match Your Filters' : 'No Orders Yet'}
          description={
            hasFilters
              ? 'Adjust your search or date range to view more orders.'
              : 'Customer orders placed through checkout will appear here automatically.'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="font-label text-label-md text-on-surface-variant">
              Showing {listQuery.data?.items.length ?? 0} of {listQuery.data?.total ?? 0} orders
            </p>
            <select
              aria-label="Sort orders"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'highest')}
              className="h-9 rounded-full border border-outline-variant bg-surface-bright px-3 font-label text-label-sm text-on-surface"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Total</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-bright">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Order
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Customer
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Payment
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Total
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface">
                    Status
                  </th>
                  <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {(listQuery.data?.items ?? []).map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low/40">
                    <td className="px-gutter-md py-gutter-sm">
                      <Link
                        to={adminOrderDetailPath(order.id)}
                        className="font-mono text-label-lg text-primary hover:underline"
                      >
                        #{order.orderNumber}
                      </Link>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {new Date(order.createdAt).toLocaleString('en-BD', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                      </p>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <p className="font-body text-body-md font-medium text-on-surface">
                        {order.customerName ?? '—'}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {order.customerPhone ?? '—'}
                        {order.district ? ` · ${order.district}` : ''}
                      </p>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <p className="font-label text-label-sm text-on-surface">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </p>
                      <Badge
                        variant={paymentStatusBadgeVariant(order.paymentStatus)}
                        className="mt-0.5"
                      >
                        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md font-medium text-primary tabular-nums">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <Badge variant={orderStatusBadgeVariant(order.orderStatus)}>
                        {ORDER_STATUS_LABELS[order.orderStatus]}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link to={adminOrderDetailPath(order.id)}>
                          <span>Manage</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(listQuery.data?.totalPages ?? 1) > 1 && (
            <Pagination
              currentPage={page}
              totalPages={listQuery.data?.totalPages ?? 1}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
