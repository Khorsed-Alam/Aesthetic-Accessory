import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Clock,
  CreditCard,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { ChartSkeleton, TableSkeletonRows } from '@/components/dashboard/DashboardSkeleton';
import { MiniBarChart, type MiniBarItem } from '@/components/dashboard/MiniBarChart';
import { RevenueAreaChart } from '@/components/dashboard/RevenueAreaChart';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { adminOrderDetailPath, adminProductEditPath, ROUTES } from '@/lib/constants';
import {
  formatDashboardCurrency,
  formatDashboardDate,
  formatNum,
  getDashboardCopy,
  type AnalyticsRange,
} from '@/lib/dashboard-i18n';
import { cn } from '@/lib/utils';
import {
  buildAnalyticsForRange,
  computeBestSellers,
  fetchAdminDashboardSnapshot,
} from '@/services/admin-dashboard.service';
import {
  ORDER_STATUS_LABELS,
  orderStatusBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
  type OrderStatus,
  type PaymentMethodCode,
} from '@/services/checkout.service';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

const RANGE_OPTIONS: AnalyticsRange[] = ['daily', 'weekly', 'monthly', 'yearly'];

const STATUS_BAR_COLORS: Partial<Record<OrderStatus, string>> = {
  pending: 'bg-warning',
  confirmed: 'bg-secondary',
  processing: 'bg-primary/70',
  packed: 'bg-primary/80',
  shipped: 'bg-primary/90',
  out_for_delivery: 'bg-primary',
  delivered: 'bg-success',
  cancelled: 'bg-error',
  returned: 'bg-error/70',
};

/**
 * Premium animated Admin Dashboard Overview (`/admin`).
 * Uses 100% live Supabase data under existing RLS policies — zero fabricated KPIs or deltas.
 */
export function AdminDashboardPage() {
  const locale = useDashboardPrefs((s) => s.locale);
  const copy = getDashboardCopy(locale);
  const [range, setRange] = useState<AnalyticsRange>('monthly');

  const query = useQuery({
    queryKey: ['admin', 'dashboard', 'snapshot'],
    queryFn: fetchAdminDashboardSnapshot,
    staleTime: 1000 * 30,
  });

  const snapshot = query.data;

  const analytics = useMemo(
    () => (snapshot ? buildAnalyticsForRange(snapshot, range, locale) : null),
    [snapshot, range, locale]
  );

  const bestSellers = useMemo(() => (snapshot ? computeBestSellers(snapshot) : []), [snapshot]);

  const statusBars: MiniBarItem[] = useMemo(() => {
    if (!snapshot) return [];
    const counts = new Map<OrderStatus, number>();
    for (const o of snapshot.orders) {
      counts.set(o.orderStatus, (counts.get(o.orderStatus) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([status, count]) => ({
        key: status,
        label: ORDER_STATUS_LABELS[status] ?? status,
        value: count,
        displayValue: formatNum(count, locale),
        colorClass: STATUS_BAR_COLORS[status] ?? 'bg-primary',
      }));
  }, [snapshot, locale]);

  const paymentBars: MiniBarItem[] = useMemo(() => {
    if (!snapshot) return [];
    const totals = new Map<PaymentMethodCode, number>();
    for (const o of snapshot.orders) {
      if (o.orderStatus === 'cancelled' || o.orderStatus === 'returned') continue;
      totals.set(o.paymentMethod, (totals.get(o.paymentMethod) ?? 0) + o.totalAmount);
    }
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([method, amount]) => ({
        key: method,
        label: PAYMENT_METHOD_LABELS[method] ?? method,
        value: amount,
        displayValue: formatDashboardCurrency(amount, locale),
        colorClass: method === 'cod' ? 'bg-secondary' : 'bg-primary',
      }));
  }, [snapshot, locale]);

  const rangeLabelMap: Record<AnalyticsRange, string> = {
    daily: copy.rangeDaily,
    weekly: copy.rangeWeekly,
    monthly: copy.rangeMonthly,
    yearly: copy.rangeYearly,
  };

  if (query.isError) {
    return (
      <ErrorState
        title={copy.dashboardOverview}
        description={copy.loadError}
        onRetry={() => void query.refetch()}
        retryLabel={copy.retry}
      />
    );
  }

  const isLoading = query.isLoading;
  const recentOrders = snapshot?.orders.slice(0, 6) ?? [];
  const totalAlertCount = (snapshot?.lowStockCount ?? 0) + (snapshot?.outOfStockCount ?? 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h2 className="font-headline text-headline-md text-on-surface">{copy.welcomeAdmin}</h2>
          <p className="font-body text-body-md text-on-surface-variant">{copy.adminSubtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="self-start sm:self-auto"
        >
          <RefreshCw
            className={cn('h-4 w-4', query.isFetching && 'animate-spin')}
            strokeWidth={1.75}
          />
          <span>{copy.refresh}</span>
        </Button>
      </div>

      {/* A. Animated KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          label={copy.totalRevenue}
          value={analytics?.totalRevenue ?? 0}
          isCurrency
          locale={locale}
          icon={Banknote}
          tone="primary"
          deltaPercent={analytics?.revenueDelta ?? null}
          comparisonLabel={copy.vsPrevPeriod}
          hint={copy.noPriorData}
          loading={isLoading}
          delayIndex={0}
        />
        <StatCard
          label={copy.totalOrders}
          value={analytics?.totalOrders ?? 0}
          locale={locale}
          icon={ShoppingBag}
          tone="secondary"
          deltaPercent={analytics?.ordersDelta ?? null}
          comparisonLabel={copy.vsPrevPeriod}
          hint={copy.noPriorData}
          loading={isLoading}
          delayIndex={1}
          to={ROUTES.adminOrders}
        />
        <StatCard
          label={copy.totalProducts}
          value={snapshot?.totalProducts ?? 0}
          locale={locale}
          icon={Package}
          tone="primary"
          hint={
            snapshot
              ? copy.activeDraftHint(snapshot.activeProducts, snapshot.draftProducts)
              : undefined
          }
          loading={isLoading}
          delayIndex={2}
          to={ROUTES.adminProducts}
        />
        <StatCard
          label={copy.totalCustomers}
          value={snapshot?.customers.length ?? 0}
          locale={locale}
          icon={Users}
          tone="success"
          hint={analytics ? copy.newCustomersHint(analytics.newCustomers) : undefined}
          loading={isLoading}
          delayIndex={3}
        />
        <StatCard
          label={copy.pendingOrders}
          value={analytics?.pendingOrders ?? 0}
          locale={locale}
          icon={Clock}
          tone="warning"
          hint={copy.awaitingFulfillment}
          loading={isLoading}
          delayIndex={4}
          to={ROUTES.adminOrders}
        />
        <StatCard
          label={copy.lowStockProducts}
          value={totalAlertCount}
          locale={locale}
          icon={AlertTriangle}
          tone={totalAlertCount > 0 ? 'error' : 'success'}
          hint={snapshot ? copy.outOfStockHint(snapshot.outOfStockCount) : undefined}
          loading={isLoading}
          delayIndex={5}
          to={ROUTES.adminProducts}
        />
      </div>

      {/* B. Revenue Analytics + Side Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="aa-dash-card flex flex-col gap-5 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] sm:p-6 xl:col-span-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" strokeWidth={1.75} />
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {copy.revenueAnalytics}
                </h3>
              </div>
              <p className="mt-0.5 font-label text-label-sm text-on-surface-variant">
                {copy.revenueTrendSubtitle}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Analytics period"
              className="inline-flex w-fit rounded-xl border border-outline-variant bg-surface-container-low p-1"
            >
              {RANGE_OPTIONS.map((opt) => {
                const active = range === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRange(opt)}
                    className={cn(
                      'cursor-pointer rounded-lg px-3 py-1.5 font-label text-label-sm transition-all duration-200',
                      active
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    {rangeLabelMap[opt]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl bg-surface-container-low/60 p-3.5 sm:gap-4">
            <div>
              <p className="font-label text-[11px] text-on-surface-variant">{copy.periodRevenue}</p>
              <p className="mt-0.5 font-mono text-title-md font-semibold text-primary tabular-nums sm:text-title-lg">
                {isLoading ? '—' : formatDashboardCurrency(analytics?.periodRevenue ?? 0, locale)}
              </p>
            </div>
            <div>
              <p className="font-label text-[11px] text-on-surface-variant">{copy.periodOrders}</p>
              <p className="mt-0.5 font-mono text-title-md font-semibold text-on-surface tabular-nums sm:text-title-lg">
                {isLoading ? '—' : formatNum(analytics?.periodOrders ?? 0, locale)}
              </p>
            </div>
            <div>
              <p className="font-label text-[11px] text-on-surface-variant">{copy.avgOrderValue}</p>
              <p className="mt-0.5 font-mono text-title-md font-semibold text-on-surface tabular-nums sm:text-title-lg">
                {isLoading ? '—' : formatDashboardCurrency(analytics?.avgOrderValue ?? 0, locale)}
              </p>
            </div>
          </div>

          {isLoading ? (
            <ChartSkeleton />
          ) : (
            <RevenueAreaChart
              key={range}
              data={analytics?.series ?? []}
              locale={locale}
              emptyLabel={copy.noChartData}
              ordersLabel={copy.orders.toLowerCase()}
            />
          )}
        </section>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)]">
            <h3 className="font-headline text-headline-sm text-on-surface">
              {copy.orderBreakdown}
            </h3>
            <MiniBarChart items={statusBars} emptyLabel={copy.noOrdersYet} />
          </section>

          <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)]">
            <h3 className="font-headline text-headline-sm text-on-surface">
              {copy.paymentBreakdown}
            </h3>
            <MiniBarChart items={paymentBars} emptyLabel={copy.noOrdersYet} />
          </section>
        </div>
      </div>

      {/* C. Recent Orders Table */}
      <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-headline text-headline-sm text-on-surface">{copy.recentOrders}</h3>
          <Link
            to={ROUTES.adminOrders}
            className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
          >
            <span>{copy.viewAllOrders}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        {!isLoading && recentOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />}
            title={copy.noOrdersYet}
            description={copy.noOrdersHint}
          />
        ) : (
          <div className="-mx-5 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                  <th className="px-4 py-2.5">{copy.colOrder}</th>
                  <th className="px-4 py-2.5">{copy.colCustomer}</th>
                  <th className="px-4 py-2.5">{copy.colDate}</th>
                  <th className="px-4 py-2.5">{copy.colTotal}</th>
                  <th className="px-4 py-2.5">{copy.colPayment}</th>
                  <th className="px-4 py-2.5">{copy.colStatus}</th>
                  <th className="px-4 py-2.5 text-right">{copy.colAction}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <TableSkeletonRows rows={5} cols={7} />
                ) : (
                  recentOrders.map((order, idx) => (
                    <tr
                      key={order.id}
                      style={{ animationDelay: `${idx * 45}ms` }}
                      className="aa-dash-row border-t border-outline-variant/60 hover:bg-surface-container-low/55"
                    >
                      <td className="px-4 py-3 font-mono text-label-md font-medium text-primary">
                        #{order.orderNumber}
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-3 font-body text-body-md text-on-surface">
                        {order.customerName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-label text-label-sm text-on-surface-variant">
                        {formatDashboardDate(order.createdAt, locale, true)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-label-md font-medium text-on-surface tabular-nums">
                        {formatDashboardCurrency(order.totalAmount, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-label text-[11px] text-on-surface-variant">
                            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                          </span>
                          <Badge variant={paymentStatusBadgeVariant(order.paymentStatus)}>
                            {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={orderStatusBadgeVariant(order.orderStatus)}>
                          {ORDER_STATUS_LABELS[order.orderStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link to={adminOrderDetailPath(order.id)}>
                            <span>{copy.viewDetails}</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* D & E. Product Performance + Inventory Alerts + Customer Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Best Sellers */}
        <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)]">
          <h3 className="font-headline text-headline-sm text-on-surface">{copy.bestSellers}</h3>
          <MiniBarChart
            items={bestSellers.map((bs) => ({
              key: bs.key,
              label: bs.name,
              value: bs.units,
              displayValue: `${copy.unitsSold(bs.units)} · ${formatDashboardCurrency(bs.revenue, locale)}`,
              colorClass: 'bg-primary',
            }))}
            emptyLabel={copy.noSalesData}
          />
        </section>

        {/* Inventory Alerts */}
        <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-headline-sm text-on-surface">
              {copy.inventoryAlerts}
            </h3>
            {totalAlertCount > 0 && (
              <Badge variant="error">{formatNum(totalAlertCount, locale)}</Badge>
            )}
          </div>
          {!snapshot || snapshot.inventoryAlerts.length === 0 ? (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low/40 px-4 text-center">
              <p className="font-body text-body-md text-success">{copy.healthyStock}</p>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/60">
              {snapshot.inventoryAlerts.slice(0, 5).map((item) => (
                <li key={item.productId} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-title text-label-lg text-on-surface">{item.name}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Badge variant={item.isOutOfStock ? 'error' : 'warning'}>
                        {item.isOutOfStock ? copy.outOfStock : copy.lowStock}
                      </Badge>
                      <span className="font-label text-[11px] text-on-surface-variant">
                        {copy.leftInStock(item.available)}
                      </span>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link to={adminProductEditPath(item.productId)}>{copy.restock}</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Customer Insights */}
        <section className="aa-dash-card flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)]">
          <h3 className="font-headline text-headline-sm text-on-surface">
            {copy.customerInsights}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface-container-low p-3">
              <p className="font-label text-[11px] text-on-surface-variant">{copy.newInPeriod}</p>
              <p className="mt-0.5 font-mono text-title-lg font-semibold text-on-surface tabular-nums">
                {formatNum(analytics?.newCustomers ?? 0, locale)}
              </p>
            </div>
            <div className="rounded-xl bg-surface-container-low p-3">
              <p className="font-label text-[11px] text-on-surface-variant">
                {copy.returningCustomers}
              </p>
              <p className="mt-0.5 font-mono text-title-lg font-semibold text-primary tabular-nums">
                {formatNum(analytics?.returningCustomers ?? 0, locale)}
              </p>
              <p className="font-label text-[10px] text-on-surface-variant">{copy.returningNote}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              {copy.recentCustomers}
            </p>
            {!snapshot || snapshot.customers.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant">
                {copy.noCustomersYet}
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant/60">
                {snapshot.customers.slice(0, 4).map((cust) => (
                  <li key={cust.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                        <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-label text-label-md font-medium text-on-surface">
                          {cust.fullName}
                        </p>
                        <p className="truncate font-label text-[11px] text-on-surface-variant">
                          {formatDashboardDate(cust.createdAt, locale)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {copy.ordersCountLabel(cust.orderCount)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* F. Quick Actions (Strictly real existing routes) */}
      <section className="flex flex-col gap-3">
        <h3 className="font-headline text-headline-sm text-on-surface">{copy.quickActions}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              to: ROUTES.adminProductNew,
              icon: Plus,
              title: copy.addProduct,
              desc: copy.quickAddDesc,
            },
            {
              to: ROUTES.adminOrders,
              icon: ShoppingBag,
              title: copy.manageOrders,
              desc: copy.quickOrdersDesc,
            },
            {
              to: ROUTES.adminProducts,
              icon: Package,
              title: copy.viewProducts,
              desc: copy.quickProductsDesc,
            },
            {
              to: ROUTES.adminPayments,
              icon: CreditCard,
              title: copy.paymentManagement,
              desc: copy.quickPaymentsDesc,
            },
          ].map(({ to, icon: Icon, title, desc }, idx) => (
            <Link
              key={to}
              to={to}
              style={{ animationDelay: `${idx * 50}ms` }}
              className="aa-dash-card group flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-4 shadow-[var(--shadow-ambient)] hover:border-primary/50"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-title text-label-lg font-semibold leading-snug text-on-surface">
                  {title}
                </p>
                <p className="mt-0.5 font-label text-[11px] leading-snug text-on-surface-variant">
                  {desc}
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-on-surface-variant transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
                strokeWidth={1.75}
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
