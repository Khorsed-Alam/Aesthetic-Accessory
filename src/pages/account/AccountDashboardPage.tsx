import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Heart, MapPin, Package, ShoppingBag, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { fetchAddresses, fetchCustomerOrders } from '@/services/account.service';
import { selectWishlistCount, useWishlistStore } from '@/stores';

/**
 * Customer Account Dashboard reproducing Stitch `my_account_dashboard/code.html`
 * using live Supabase queries and Zustand wishlist count — zero fabricated stats.
 */
export function AccountDashboardPage() {
  const { user, profile } = useAuth();
  const wishlistCount = useWishlistStore(selectWishlistCount);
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
  const pendingCount = orders.filter((o) =>
    ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(
      o.order_status
    )
  ).length;
  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'there';

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-gutter-md rounded-xl border border-outline-variant bg-primary-container p-gutter-lg sm:flex-row sm:items-center sm:p-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md uppercase tracking-widest text-secondary">
            My Account
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
            Welcome back, {displayName}!
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your profile, saved delivery addresses, wishlist, and future order history.
          </p>
        </div>
        <Button asChild className="shrink-0 self-start sm:self-center">
          <Link to={ROUTES.products}>
            <span>Continue Shopping</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {/* Real KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
          <div>
            <p className="font-label text-label-md text-on-surface-variant">Total Orders</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {ordersQuery.isLoading ? '—' : orders.length}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-primary">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
          <div>
            <p className="font-label text-label-md text-on-surface-variant">Active Orders</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {ordersQuery.isLoading ? '—' : pendingCount}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-primary">
            <Package className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </span>
        </div>

        <Link
          to={ROUTES.wishlist}
          className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg transition-colors hover:border-rose-gold"
        >
          <div>
            <p className="font-label text-label-md text-on-surface-variant">Wishlist Items</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {wishlistCount}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-primary">
            <Heart className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* Recent Orders */}
      <section className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
        <div className="mb-gutter-md flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface">Recent Orders</h2>
          <Link
            to={ROUTES.orders}
            className="font-label text-label-md text-primary hover:underline"
          >
            View All Orders
          </Link>
        </div>

        {ordersQuery.isLoading ? (
          <LoadingState label="Loading orders…" />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />}
            title="You Haven't Placed Any Orders Yet"
            description="Once checkout goes live in Phase 08 and you place an order, it will appear here with live status updates."
            action={
              <Button asChild variant="outline">
                <Link to={ROUTES.products}>Explore Accessories</Link>
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-outline-variant">
            {orders.slice(0, 3).map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-gutter-md py-gutter-md"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <span className="font-mono text-title-md text-on-surface">
                      #{order.order_number}
                    </span>
                    <Badge variant="default" className="capitalize">
                      {order.order_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="font-label text-label-md text-on-surface-variant">
                    {order.item_count} {order.item_count === 1 ? 'item' : 'items'} · Placed{' '}
                    {new Date(order.created_at).toLocaleDateString('en-BD', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <span className="font-mono text-mono-md font-medium text-primary tabular-nums">
                  {formatPrice(order.total_amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account Info & Saved Address Summary */}
      <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">Profile Summary</h2>
            <Link
              to={ROUTES.accountProfile}
              className="font-label text-label-md text-primary hover:underline"
            >
              Edit Profile
            </Link>
          </div>
          <dl className="flex flex-col gap-gutter-xs font-body text-body-md">
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">Full Name</dt>
              <dd className="text-on-surface">{profile?.full_name || 'Not set'}</dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">Email Address</dt>
              <dd className="flex flex-wrap items-center gap-gutter-xs text-on-surface">
                <span>{user?.email}</span>
                {user?.email_confirmed_at && (
                  <Badge variant="default" className="gap-1">
                    <UserCheck className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    Verified
                  </Badge>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">Phone Number</dt>
              <dd className="text-on-surface">{profile?.phone || 'Not added'}</dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">Default Address</h2>
            <Link
              to={ROUTES.accountAddresses}
              className="font-label text-label-md text-primary hover:underline"
            >
              Manage Addresses
            </Link>
          </div>
          {addressesQuery.isLoading ? (
            <LoadingState label="Loading address…" />
          ) : defaultAddress ? (
            <div className="flex flex-col gap-0.5 font-body text-body-md text-on-surface-variant">
              <div className="flex items-center gap-gutter-xs">
                <MapPin className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  {defaultAddress.full_name}
                </span>
                <Badge variant="outline" className="capitalize">
                  {defaultAddress.address_type}
                </Badge>
              </div>
              <p>{defaultAddress.phone}</p>
              <p>
                {defaultAddress.address_line}
                {defaultAddress.area ? `, ${defaultAddress.area}` : ''}
              </p>
              <p>
                {defaultAddress.city}, {defaultAddress.district}
                {defaultAddress.division ? `, ${defaultAddress.division}` : ''}
                {defaultAddress.postal_code ? ` ${defaultAddress.postal_code}` : ''}
              </p>
            </div>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">
              No delivery address saved yet. Add one now to save time during checkout.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
