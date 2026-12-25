import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CloudCheck,
  Heart,
  Loader2,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { ProductBadge } from '@/components/product/ProductBadge';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductPrice } from '@/components/product/ProductPrice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { productPath, ROUTES } from '@/lib/constants';
import { getProductBadge } from '@/lib/product-utils';
import type { LiveProduct } from '@/services/catalog.mapper';
import { fetchProductsByIds } from '@/services/catalog.service';
import { useWishlistStore } from '@/stores';

/**
 * Server-synced Wishlist page preserving Stitch `wishlist/code.html` & `empty_wishlist/code.html`.
 * Uses live Supabase `wishlists`/`wishlist_items` for authenticated users and `localStorage` for guests.
 */
export function WishlistPage() {
  const wishlistItems = useWishlistStore((s) => s.items);
  const mode = useWishlistStore((s) => s.mode);
  const isSyncing = useWishlistStore((s) => s.isSyncing);
  const pendingIds = useWishlistStore((s) => s.pendingIds);
  const lastError = useWishlistStore((s) => s.lastError);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const moveItemToCart = useWishlistStore((s) => s.moveItemToCart);
  const dismissError = useWishlistStore((s) => s.dismissError);
  const [movedNote, setMovedNote] = useState<string | null>(null);

  const uuidIds = wishlistItems
    .map((entry) => entry.productId)
    .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));

  const productsQuery = useQuery({
    queryKey: ['catalog', 'wishlist', [...uuidIds].sort().join(',')],
    queryFn: () => fetchProductsByIds(uuidIds),
    enabled: uuidIds.length > 0,
  });

  const liveProducts = productsQuery.data ?? [];
  const liveIds = new Set(liveProducts.map((p) => p.id));
  const missingIds = productsQuery.isSuccess ? uuidIds.filter((id) => !liveIds.has(id)) : [];

  const handleMoveToCart = async (product: LiveProduct) => {
    setMovedNote(null);
    const ok = await moveItemToCart(product);
    if (ok) {
      setMovedNote(`Moved “${product.name}” to your shopping bag.`);
    }
  };

  return (
    <>
      <PageHeader
        title="Your Wishlist"
        subtitle="Your favorite little treasures, synced and checked against live availability."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'Wishlist' }]}
        meta={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {wishlistItems.length > 0 && (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {wishlistItems.length} Saved {wishlistItems.length === 1 ? 'Item' : 'Items'}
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
                    : 'Guest Wishlist (Local)'}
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
              <button type="button" aria-label="Dismiss error" onClick={dismissError}>
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          {movedNote && (
            <p
              role="status"
              className="rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success"
            >
              {movedNote}{' '}
              <Link to={ROUTES.cart} className="underline hover:no-underline">
                View Bag
              </Link>
            </p>
          )}

          {missingIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-lg border border-warning/30 bg-warning-container px-gutter-md py-gutter-sm font-label text-label-md text-warning">
              <span>
                {missingIds.length} saved {missingIds.length === 1 ? 'item is' : 'items are'} no
                longer available in our catalog.
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => missingIds.forEach((id) => removeItem(id))}
              >
                Remove Unavailable
              </Button>
            </div>
          )}

          {productsQuery.isLoading ? (
            <LoadingState label="Loading saved items…" />
          ) : productsQuery.isError ? (
            <ErrorState
              title="Could Not Load Wishlist"
              description="Unable to fetch your saved accessories right now."
              onRetry={() => void productsQuery.refetch()}
            />
          ) : liveProducts.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
              title="Your Wishlist Is Waiting"
              description="Tap the heart icon on any necklace, earring, or hair accessory to save your favorites here and revisit them whenever you're ready."
              action={
                <div className="flex flex-wrap justify-center gap-gutter-sm">
                  <Button asChild size="lg">
                    <Link to={ROUTES.products}>
                      <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Continue Shopping</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to={ROUTES.bestSellers}>
                      <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Explore Best Sellers</span>
                    </Link>
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <Link
                  to={ROUTES.products}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Continue Shopping</span>
                </Link>
                <Button type="button" variant="ghost" size="sm" onClick={clearWishlist}>
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Clear Wishlist</span>
                </Button>
              </div>

              <div className="grid grid-cols-2 items-stretch gap-gutter-md md:grid-cols-3 lg:grid-cols-4 lg:gap-gutter-lg">
                {liveProducts.map((product) => {
                  const badge = getProductBadge(product);
                  const inStock = product.availability !== 'out_of_stock';
                  const busy = pendingIds.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className="group flex h-full flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-bright transition-colors hover:border-rose-gold"
                    >
                      <div className="relative">
                        <Link to={productPath(product.slug)} className="block">
                          <ProductImage
                            src={product.images[0]?.url}
                            alt={product.images[0]?.alt ?? product.name}
                            aspect="square"
                          />
                        </Link>
                        {badge && (
                          <ProductBadge
                            kind={badge.kind}
                            label={badge.label}
                            className="absolute top-2 left-2"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Remove ${product.name} from wishlist`}
                          onClick={() => removeItem(product.id)}
                          className="absolute top-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-bright text-on-surface-variant transition-colors hover:border-error hover:text-error disabled:opacity-50 cursor-pointer"
                        >
                          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col gap-gutter-xs p-gutter-md">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-label text-label-sm uppercase tracking-wider text-secondary">
                            {product.categoryLabel}
                          </span>
                          <Badge
                            variant={
                              !inStock
                                ? 'error'
                                : product.availability === 'low_stock'
                                  ? 'warning'
                                  : 'status'
                            }
                          >
                            {!inStock
                              ? 'Out of Stock'
                              : product.availability === 'low_stock'
                                ? `${product.availableQuantity} left`
                                : 'In Stock'}
                          </Badge>
                        </div>

                        <Link
                          to={productPath(product.slug)}
                          className="font-title text-title-md text-on-surface hover:text-primary line-clamp-2"
                        >
                          {product.name}
                        </Link>
                        <ProductPrice
                          price={product.price}
                          compareAtPrice={product.compareAtPrice}
                        />
                        <div className="mt-auto pt-gutter-sm">
                          <Button
                            type="button"
                            variant="soft"
                            size="sm"
                            disabled={!inStock || busy}
                            onClick={() => void handleMoveToCart(product)}
                            className="w-full"
                          >
                            {busy ? (
                              <Loader2
                                className="h-4 w-4 animate-spin"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            ) : (
                              <ShoppingBag
                                className="h-4 w-4"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                            )}
                            <span>{inStock ? 'Move to Bag' : 'Out of Stock'}</span>
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </Container>
      </SectionWrapper>
    </>
  );
}
