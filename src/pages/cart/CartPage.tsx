import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CloudCheck,
  Heart,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { ProductImage } from '@/components/product/ProductImage';
import { QuantitySelector } from '@/components/product/QuantitySelector';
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
import { productPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { fetchShippingZones } from '@/services/cart.service';
import { selectCartCount, selectCartSavings, selectCartSubtotal, useCartStore } from '@/stores';
import type { CartItem } from '@/types';

/**
 * Server-synced Shopping Bag page preserving the Stitch `shopping_bag/code.html` layout.
 * Uses live Supabase `carts`/`cart_items` when authenticated and `localStorage` for guests.
 * Estimated shipping & free-shipping threshold read live from `public.shipping_zones`.
 */
export function CartPage() {
  const items = useCartStore((s) => s.items);
  const mode = useCartStore((s) => s.mode);
  const isSyncing = useCartStore((s) => s.isSyncing);
  const pendingKeys = useCartStore((s) => s.pendingKeys);
  const lastError = useCartStore((s) => s.lastError);
  const warnings = useCartStore((s) => s.warnings);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const dismissError = useCartStore((s) => s.dismissError);
  const dismissWarnings = useCartStore((s) => s.dismissWarnings);
  const refreshServerCart = useCartStore((s) => s.refreshServerCart);

  const count = useCartStore(selectCartCount);
  const subtotal = useCartStore(selectCartSubtotal);
  const savings = useCartStore(selectCartSavings);

  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [pendingRemove, setPendingRemove] = useState<CartItem | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const zonesQuery = useQuery({
    queryKey: ['catalog', 'shipping_zones'],
    queryFn: fetchShippingZones,
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (mode === 'authenticated') {
      void refreshServerCart();
    }
  }, [mode, refreshServerCart]);

  const zones = zonesQuery.data ?? [];
  const activeZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0] ?? null;
  const qualifiesFreeShipping = Boolean(
    activeZone?.freeShippingThreshold !== null &&
    activeZone?.freeShippingThreshold !== undefined &&
    subtotal >= activeZone.freeShippingThreshold
  );
  const shippingFee = activeZone
    ? qualifiesFreeShipping || subtotal === 0
      ? 0
      : activeZone.deliveryFee
    : 0;
  const remainingForFreeShipping =
    activeZone?.freeShippingThreshold !== null &&
    activeZone?.freeShippingThreshold !== undefined &&
    subtotal > 0
      ? Math.max(0, activeZone.freeShippingThreshold - subtotal)
      : 0;
  const freeShippingProgress =
    activeZone?.freeShippingThreshold && activeZone.freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / activeZone.freeShippingThreshold) * 100))
      : 0;

  const estimatedTotal = subtotal + shippingFee;
  const hasBlockingItems = items.some((i) => i.isUnavailable || i.availability === 'out_of_stock');

  return (
    <>
      <PageHeader
        title="Your Shopping Bag"
        subtitle="Review your handpicked accessories with live stock validation before heading to checkout."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'Shopping Bag' }]}
        meta={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {count > 0 && (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {count} {count === 1 ? 'Item' : 'Items'} in Your Bag
              </span>
            )}
            <Badge variant={mode === 'authenticated' ? 'status' : 'outline'} className="gap-1">
              {isSyncing ? (
                <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              ) : mode === 'authenticated' ? (
                <CloudCheck className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              ) : null}
              <span>
                {isSyncing
                  ? 'Syncing…'
                  : mode === 'authenticated'
                    ? 'Synced to Account'
                    : 'Guest Bag (Local)'}
              </span>
            </Badge>
          </div>
        }
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container className="flex flex-col gap-gutter-md">
          {lastError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm text-on-error-container"
            >
              <div className="flex items-start gap-gutter-xs">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <p className="font-label text-label-md">{lastError}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={dismissError}
                className="shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          {warnings.length > 0 && (
            <div
              role="status"
              className="flex items-start justify-between gap-gutter-sm rounded-lg border border-warning/30 bg-warning-container px-gutter-md py-gutter-sm text-warning"
            >
              <ul className="space-y-0.5 font-label text-label-md">
                {warnings.map((w, idx) => (
                  <li key={`${w}-${idx}`}>{w}</li>
                ))}
              </ul>
              <button
                type="button"
                aria-label="Dismiss notices"
                onClick={dismissWarnings}
                className="shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          {isSyncing && items.length === 0 ? (
            <LoadingState label="Loading your shopping bag…" />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
              title="Your Shopping Bag Is Empty"
              description="You haven't added any accessories yet. Explore our women's jewelry, hair clips, and joyful kids' gift sets to find something special."
              action={
                <div className="flex flex-wrap justify-center gap-gutter-sm">
                  <Button asChild size="lg">
                    <Link to={ROUTES.products}>
                      <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Continue Shopping</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to={ROUTES.wishlist}>
                      <Heart className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>View Wishlist</span>
                    </Link>
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
              {/* Items List */}
              <div className="flex flex-col gap-gutter-md lg:col-span-8">
                {/* Real DB-backed Free Shipping Progress Bar */}
                {activeZone?.freeShippingThreshold && subtotal > 0 && (
                  <div className="flex flex-col gap-gutter-xs rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
                    <div className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface">
                      <Truck
                        className="h-4 w-4 text-primary"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      {qualifiesFreeShipping ? (
                        <span className="text-success">
                          You unlocked <strong>Free Delivery</strong> for {activeZone.zoneName}!
                        </span>
                      ) : (
                        <span>
                          Add{' '}
                          <strong className="font-mono text-primary tabular-nums">
                            {formatPrice(remainingForFreeShipping)}
                          </strong>{' '}
                          more for free delivery ({activeZone.zoneName})
                        </span>
                      )}
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-surface-enter"
                        style={{ width: `${freeShippingProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <Link
                    to={ROUTES.products}
                    className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Continue Shopping</span>
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmClearOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Empty Bag</span>
                  </Button>
                </div>

                <div className="flex flex-col divide-y divide-outline-variant overflow-hidden rounded-xl border border-outline-variant bg-surface-bright">
                  {items.map((item) => {
                    const lineTotal = item.unitPrice * item.quantity;
                    const busy = pendingKeys.includes(item.key);
                    const unavailable = item.isUnavailable || item.availability === 'out_of_stock';
                    const maxQty =
                      typeof item.availableQuantity === 'number' && item.availableQuantity > 0
                        ? Math.min(99, item.availableQuantity)
                        : 99;

                    return (
                      <article
                        key={item.key}
                        className="flex flex-col gap-gutter-md p-gutter-md sm:flex-row sm:items-center sm:p-gutter-lg"
                      >
                        <Link
                          to={item.slug ? productPath(item.slug) : ROUTES.products}
                          className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low"
                        >
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.name}
                            aspect="square"
                            zoomOnHover={false}
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                          <div className="flex flex-wrap items-center gap-gutter-xs">
                            <span className="font-label text-label-sm uppercase tracking-wider text-secondary">
                              {item.categoryLabel}
                            </span>
                            {item.isUnavailable ? (
                              <Badge variant="error">No Longer Available</Badge>
                            ) : item.availability === 'out_of_stock' ? (
                              <Badge variant="error">Out of Stock</Badge>
                            ) : item.availability === 'low_stock' ? (
                              <Badge variant="warning">
                                Low Stock ({item.availableQuantity ?? 0} left)
                              </Badge>
                            ) : null}
                            {item.priceChanged && <Badge variant="warning">Price Updated</Badge>}
                          </div>

                          <Link
                            to={item.slug ? productPath(item.slug) : ROUTES.products}
                            className="font-title text-title-md text-on-surface hover:text-primary"
                          >
                            {item.name}
                          </Link>
                          {item.variantLabel && (
                            <p className="font-label text-label-md text-on-surface-variant">
                              Option: {item.variantLabel}
                            </p>
                          )}
                          <p className="font-mono text-label-md text-on-surface-variant tabular-nums">
                            {formatPrice(item.unitPrice)} per item
                            {typeof item.compareAtPrice === 'number' &&
                              item.compareAtPrice > item.unitPrice && (
                                <span className="ml-2 line-through">
                                  {formatPrice(item.compareAtPrice)}
                                </span>
                              )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-gutter-md sm:flex-col sm:items-end">
                          <QuantitySelector
                            value={item.quantity}
                            max={maxQty}
                            disabled={busy || unavailable}
                            onChange={(next) => updateQuantity(item.key, next)}
                          />
                          <div className="flex items-center gap-gutter-md">
                            <span className="font-mono text-mono-md font-medium text-primary tabular-nums">
                              {unavailable ? '—' : formatPrice(lineTotal)}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              aria-label={`Remove ${item.name} from bag`}
                              onClick={() => setPendingRemove(item)}
                              className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant transition-colors hover:text-error disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              <aside
                aria-label="Order Summary"
                className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:sticky lg:top-24 lg:col-span-4"
              >
                <h2 className="font-headline text-headline-sm text-on-surface">Order Summary</h2>

                {zones.length > 0 && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="cart-shipping-zone"
                      className="font-label text-label-md text-on-surface-variant"
                    >
                      Estimated Delivery Zone
                    </label>
                    <select
                      id="cart-shipping-zone"
                      value={activeZone?.id ?? ''}
                      onChange={(e) => setSelectedZoneId(e.target.value)}
                      className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.zoneName} ({formatPrice(z.deliveryFee)}
                          {z.estimatedDays ? ` · ${z.estimatedDays}` : ''})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <dl className="flex flex-col gap-gutter-sm border-y border-outline-variant py-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <dt className="font-body text-body-md text-on-surface-variant">Subtotal</dt>
                    <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                      {formatPrice(subtotal)}
                    </dd>
                  </div>
                  {savings > 0 && (
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <dt className="font-body text-body-md text-on-surface-variant">
                        Total Savings
                      </dt>
                      <dd className="font-mono text-mono-md text-success tabular-nums">
                        −{formatPrice(savings)}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <dt className="font-body text-body-md text-on-surface-variant">
                      Estimated Shipping
                    </dt>
                    <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                      {!activeZone
                        ? 'Calculated at checkout'
                        : shippingFee === 0
                          ? 'Free'
                          : formatPrice(shippingFee)}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-title text-title-md text-on-surface">Estimated Total</span>
                  <span className="font-mono text-title-lg font-medium text-primary tabular-nums">
                    {formatPrice(estimatedTotal)}
                  </span>
                </div>

                {hasBlockingItems && (
                  <p className="rounded-lg bg-error-container px-gutter-sm py-gutter-xs font-label text-label-md text-on-error-container">
                    Remove unavailable or out-of-stock items before proceeding to checkout.
                  </p>
                )}

                {hasBlockingItems || subtotal <= 0 ? (
                  <Button type="button" size="lg" disabled className="w-full">
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                ) : (
                  <Button asChild size="lg" className="w-full">
                    <Link to={ROUTES.checkout}>
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </Button>
                )}

                <div className="flex items-start gap-gutter-xs rounded-lg bg-surface-container-low p-gutter-sm">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <p className="font-label text-label-md text-on-surface-variant">
                    Prices, stock, coupons, and shipping are verified atomically on Supabase at
                    checkout. Cash on Delivery is live now; online gateways activate in Phase 09.
                  </p>
                </div>
              </aside>
            </div>
          )}
        </Container>
      </SectionWrapper>

      {/* Remove Single Item Confirmation */}
      <Dialog
        open={Boolean(pendingRemove)}
        onOpenChange={(open) => (!open ? setPendingRemove(null) : undefined)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Item?</DialogTitle>
            <DialogDescription>
              Remove <strong>{pendingRemove?.name}</strong> from your shopping bag?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setPendingRemove(null)}>
              Keep Item
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (pendingRemove) removeItem(pendingRemove.key);
                setPendingRemove(null);
              }}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Empty Entire Bag Confirmation */}
      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Empty Shopping Bag?</DialogTitle>
            <DialogDescription>This removes all items from your shopping bag.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clearCart();
                setConfirmClearOpen(false);
              }}
            >
              Empty Bag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
