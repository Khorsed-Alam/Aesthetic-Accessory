import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Banknote, Heart, MapPin, Package, ShoppingBag, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { orderDetailPath, ROUTES } from '@/lib/constants';
import {
  formatDashboardCurrency,
  formatDashboardDate,
  getDashboardCopy,
  getDhakaGreetingKey,
} from '@/lib/dashboard-i18n';
import { cn } from '@/lib/utils';
import { fetchAddresses, fetchCustomerOrders } from '@/services/account.service';
import {
  ORDER_STATUS_LABELS,
  ORDER_TRACKING_STEPS,
  orderStatusBadgeVariant,
  PAYMENT_STATUS_LABELS,
  paymentStatusBadgeVariant,
  type OrderStatus,
  type PaymentStatus,
} from '@/services/checkout.service';
import { selectWishlistCount, useWishlistStore } from '@/stores';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

/**
 * Customer Account Dashboard (`/account`) with live Supabase data, animated KPIs,
 * clickable order tracking summaries, light/dark theme support, and EN/BN localization.
 */
export function AccountDashboardPage() {
  const { user, profile } = useAuth();
  const wishlistCount = useWishlistStore(selectWishlistCount);
  const locale = useDashboardPrefs((s) => s.locale);
  const copy = getDashboardCopy(locale);
  const userId = user?.id ?? '';

  const ordersQuery = useQuery({
    queryKey: ['account', 'orders', userId],
    queryFn: () => fetchCustomerOrders(userId),
    enabled: Boolean(userId),
  });

  const addressesQuery = useQuery({
    queryKey: ['account', 'addresses', userId],
    queryFn: () => fetchAddresses(userId),
    enabled: Boolean(userId),
  });

  const orders = ordersQuery.data ?? [];
  const addresses = addressesQuery.data ?? [];
  const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0] ?? null;

  const activeCount = orders.filter((o) =>
    ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(
      o.order_status
    )
  ).length;
  const totalSpent = orders
    .filter((o) => o.order_status !== 'cancelled' && o.order_status !== 'returned')
    .reduce((sum, o) => sum + o.total_amount, 0);

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'there';
  const greeting = copy[getDhakaGreetingKey()];

  return (
    <div className="flex flex-col gap-6">
      {/* Personalized Welcome Banner */}
      <div className="aa-dash-card flex flex-col justify-between gap-4 rounded-2xl border border-outline-variant bg-primary-container p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-widest text-secondary">
            {copy.myAccount}
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            {greeting}, {displayName}!
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">{copy.customerSubtitle}</p>
        </div>
        <Button asChild className="shrink-0 self-start sm:self-center">
          <Link to={ROUTES.products}>
            <span>{copy.continueShopping}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {/* Animated Customer KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={copy.totalOrders}
          value={orders.length}
          locale={locale}
          icon={ShoppingBag}
          tone="primary"
          loading={ordersQuery.isLoading}
          delayIndex={0}
          to={ROUTES.orders}
        />
        <StatCard
          label={copy.activeOrders}
          value={activeCount}
          locale={locale}
          icon={Package}
          tone="warning"
          loading={ordersQuery.isLoading}
          delayIndex={1}
          to={ROUTES.orders}
        />
        <StatCard
          label={copy.wishlistItems}
          value={wishlistCount}
          locale={locale}
          icon={Heart}
          tone="secondary"
          delayIndex={2}
          to={ROUTES.wishlist}
        />
        <StatCard
          label={copy.totalSpent}
          value={totalSpent}
          isCurrency
          locale={locale}
          icon={Banknote}
          tone="success"
          loading={ordersQuery.isLoading}
          delayIndex={3}
        />
      </div>

      {/* Recent Orders with Compact Tracking Progress */}
      <section className="aa-dash-card rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-sm text-on-surface">{copy.recentOrders}</h2>
          <Link
            to={ROUTES.orders}
            className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
          >
            <span>{copy.viewAllOrders}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        {ordersQuery.isLoading ? (
          <LoadingState label="Loading orders…" />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />}
            title={copy.noCustomerOrdersTitle}
            description={copy.noCustomerOrdersHint}
            action={
              <Button asChild variant="outline">
                <Link to={ROUTES.products}>{copy.exploreAccessories}</Link>
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-outline-variant/60">
            {orders.slice(0, 4).map((order, idx) => {
              const status = order.order_status as OrderStatus;
              const payStatus = order.payment_status as PaymentStatus;
              const stepIdx = ORDER_TRACKING_STEPS.indexOf(status);
              const pct =
                status === 'cancelled' || status === 'returned'
                  ? 0
                  : Math.max(12, ((stepIdx + 1) / ORDER_TRACKING_STEPS.length) * 100);
              return (
                <li
                  key={order.id}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className="aa-dash-row py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={orderDetailPath(order.id)}
                          className="font-mono text-title-md font-medium text-primary hover:underline"
                        >
                          #{order.order_number}
                        </Link>
                        <Badge variant={orderStatusBadgeVariant(status)}>
                          {ORDER_STATUS_LABELS[status] ?? status}
                        </Badge>
                        <Badge variant={paymentStatusBadgeVariant(payStatus)}>
                          {PAYMENT_STATUS_LABELS[payStatus] ?? payStatus}
                        </Badge>
                      </div>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {copy.itemsLabel(order.item_count)} ·{' '}
                        {formatDashboardDate(order.created_at, locale, true)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                        {formatDashboardCurrency(order.total_amount, locale)}
                      </span>
                      <Button asChild variant="outline" size="sm">
                        <Link to={orderDetailPath(order.id)}>
                          <span>{copy.trackOrder}</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Link>
                      </Button>
                    </div>
                  </div>
                  {pct > 0 && (
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-low">
                      <div
                        style={{ width: `${pct}%` }}
                        className={cn(
                          'aa-dash-bar-fill h-full rounded-full',
                          status === 'delivered' ? 'bg-success' : 'bg-primary'
                        )}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Profile Summary & Default Address */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="aa-dash-card flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant pb-3">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {copy.profileSummary}
            </h2>
            <Link
              to={ROUTES.accountProfile}
              className="font-label text-label-md text-primary hover:underline"
            >
              {copy.editProfile}
            </Link>
          </div>
          <dl className="flex flex-col gap-2 font-body text-body-md">
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant">{copy.fullName}</dt>
              <dd className="text-on-surface">{profile?.full_name || copy.notSet}</dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant">
                {copy.emailAddress}
              </dt>
              <dd className="flex flex-wrap items-center gap-2 text-on-surface">
                <span className="break-all">{user?.email}</span>
                {user?.email_confirmed_at && (
                  <Badge variant="success" className="gap-1">
                    <UserCheck className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    {copy.verified}
                  </Badge>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-surface-variant">
                {copy.phoneNumber}
              </dt>
              <dd className="text-on-surface">{profile?.phone || copy.notAdded}</dd>
            </div>
          </dl>
        </section>

        <section className="aa-dash-card flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant pb-3">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {copy.defaultAddress}
            </h2>
            <Link
              to={ROUTES.accountAddresses}
              className="font-label text-label-md text-primary hover:underline"
            >
              {copy.manageAddresses}
            </Link>
          </div>
          {addressesQuery.isLoading ? (
            <LoadingState label="Loading address…" />
          ) : defaultAddress ? (
            <div className="flex flex-col gap-1 font-body text-body-md text-on-surface-variant">
              <div className="flex flex-wrap items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  {defaultAddress.full_name}
                </span>
                <Badge variant="outline" className="capitalize">
                  {defaultAddress.address_type}
                </Badge>
              </div>
              <p className="font-mono text-label-md">{defaultAddress.phone}</p>
              <p>
                {defaultAddress.address_line}
                {defaultAddress.area ? `, ${defaultAddress.area}` : ''}
              </p>
              <p>
                {defaultAddress.city}, {defaultAddress.district}
                {defaultAddress.division ? `, ${defaultAddress.division}` : ''}
                {defaultAddress.postal_code ? ` - ${defaultAddress.postal_code}` : ''}
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-start justify-between gap-3">
              <p className="font-body text-body-md text-on-surface-variant">{copy.noAddressYet}</p>
              <Button asChild variant="outline" size="sm">
                <Link to={ROUTES.accountAddresses}>{copy.addAddress}</Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
