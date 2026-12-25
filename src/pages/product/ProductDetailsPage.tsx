import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCircle2, PackageX, SearchX, ShoppingBag, ZoomIn } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionHeading } from '@/components/layout/SectionHeading';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { AddToCartButton } from '@/components/product/AddToCartButton';
import { ProductBadge } from '@/components/product/ProductBadge';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductPrice } from '@/components/product/ProductPrice';
import { QuantitySelector } from '@/components/product/QuantitySelector';
import { RatingStars } from '@/components/product/RatingStars';
import { WishlistButton } from '@/components/product/WishlistButton';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { categoryPath, productPath, ROUTES } from '@/lib/constants';
import { getDiscountPercent, getProductBadge } from '@/lib/product-utils';
import { cn, formatPrice } from '@/lib/utils';
import { fetchProductDetailsBySlug } from '@/services/catalog.service';
import { useCartStore, useWishlistStore } from '@/stores';

/**
 * Live Supabase Product Details page.
 * Renders real product data, images, variants, per-variant inventory, approved reviews,
 * and related products from the same category.
 */
export function ProductDetailsPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySubmitted, setNotifySubmitted] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const detailsQuery = useQuery({
    queryKey: ['catalog', 'product', slug],
    queryFn: () => fetchProductDetailsBySlug(slug),
    enabled: Boolean(slug),
  });

  if (detailsQuery.isLoading) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <LoadingState label="Loading product details…" />
        </Container>
      </SectionWrapper>
    );
  }

  if (detailsQuery.isError) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <ErrorState
            title="Could Not Load Product"
            description="We had trouble fetching this product from our catalog. Please try again."
            onRetry={() => void detailsQuery.refetch()}
          />
        </Container>
      </SectionWrapper>
    );
  }

  const data = detailsQuery.data;
  if (!data) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <EmptyState
            icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
            title="Product Not Found"
            description="We could not find an active accessory matching that address. It may have been archived or moved."
            action={
              <div className="flex flex-wrap justify-center gap-gutter-sm">
                <Button asChild>
                  <Link to={ROUTES.products}>Browse All Accessories</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={ROUTES.home}>Return Home</Link>
                </Button>
              </div>
            }
          />
        </Container>
      </SectionWrapper>
    );
  }

  const { product, reviews, related } = data;

  const safeImageIndex = selectedImageIndex < product.images.length ? selectedImageIndex : 0;
  const activeImage = product.images[safeImageIndex] ?? product.images[0];
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants.find((v) => v.inStock) ??
    product.variants[0];
  const activeRawVariant = activeVariant
    ? product.rawVariants.find((rv) => rv.id === activeVariant.id)
    : undefined;

  const availableQty = activeRawVariant
    ? activeRawVariant.availableQuantity
    : product.availableQuantity;
  const lowStockThreshold = activeRawVariant
    ? activeRawVariant.lowStockThreshold
    : product.lowStockThreshold;
  const variantInStock = availableQty > 0;
  const maxOrderQty = Math.max(1, Math.min(20, availableQty));

  const effectivePrice = product.price + (activeVariant?.priceAdjustment ?? 0);
  const effectiveCompareAt = product.compareAtPrice
    ? product.compareAtPrice + (activeVariant?.priceAdjustment ?? 0)
    : null;
  const discountPercent = getDiscountPercent(effectivePrice, effectiveCompareAt);
  const savings =
    typeof effectiveCompareAt === 'number' && effectiveCompareAt > effectivePrice
      ? effectiveCompareAt - effectivePrice
      : 0;
  const isWishlisted = wishlistItems.some((item) => item.productId === product.id);

  const uniqueColors = Array.from(
    new Map(
      product.variants
        .filter((v) => v.color)
        .map((v) => [v.color!, { label: v.color!, hex: v.colorHex ?? '#C58B85' }])
    ).values()
  );

  const uniqueSizes = Array.from(
    new Set(product.variants.map((v) => v.size).filter((s): s is string => Boolean(s)))
  );

  const handleSelectColor = (color: string) => {
    const exactMatch = product.variants.find(
      (v) => v.color === color && v.size === activeVariant?.size
    );
    const fallback = product.variants.find((v) => v.color === color);
    const chosen = exactMatch ?? fallback;
    if (chosen) {
      setSelectedVariantId(chosen.id);
      setQuantity(1);
    }
  };

  const handleSelectSize = (size: string) => {
    const exactMatch = product.variants.find(
      (v) => v.size === size && v.color === activeVariant?.color
    );
    const fallback = product.variants.find((v) => v.size === size);
    const chosen = exactMatch ?? fallback;
    if (chosen) {
      setSelectedVariantId(chosen.id);
      setQuantity(1);
    }
  };

  const handleAddToCart = () => {
    if (!variantInStock) return;
    addItem(product, { quantity: Math.min(quantity, maxOrderQty), variant: activeVariant });
  };

  const handleBuyNow = () => {
    if (!variantInStock) return;
    addItem(product, { quantity: Math.min(quantity, maxOrderQty), variant: activeVariant });
    navigate(ROUTES.cart);
  };

  const handleNotifySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!notifyEmail.trim()) return;
    setNotifySubmitted(true);
    setNotifyEmail('');
  };

  const collectionTrail =
    product.collection === 'kids'
      ? { label: 'Kids', to: ROUTES.kids }
      : { label: 'Women', to: ROUTES.women };

  return (
    <>
      <SectionWrapper surface="default" spacing="sm">
        <Container className="flex flex-col gap-gutter-lg">
          <Breadcrumb
            items={[
              { label: 'Home', to: ROUTES.home },
              collectionTrail,
              { label: product.categoryLabel, to: categoryPath(product.category) },
              { label: product.name },
            ]}
          />

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
            {/* Image Gallery */}
            <div className="flex flex-col gap-gutter-md lg:col-span-6">
              <div className="group relative overflow-hidden rounded-xl border border-outline-variant bg-surface-bright">
                <ProductImage
                  src={activeImage?.url}
                  alt={activeImage?.alt ?? product.name}
                  aspect="square"
                  zoomOnHover={false}
                />
                {discountPercent && discountPercent >= 5 && (
                  <ProductBadge
                    kind="sale"
                    label={`${discountPercent}% Off`}
                    className="absolute top-gutter-md left-gutter-md"
                  />
                )}
                {!variantInStock && (
                  <ProductBadge
                    kind="out-of-stock"
                    label="Out of Stock"
                    className="absolute top-gutter-md left-gutter-md"
                  />
                )}
                {activeImage?.url && (
                  <Dialog>
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        aria-label="Zoom product image"
                        className="absolute right-gutter-md bottom-gutter-md inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-bright/95 px-gutter-md py-gutter-xs font-label text-label-md text-on-surface transition-colors hover:border-primary hover:text-primary cursor-pointer"
                      >
                        <ZoomIn className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        <span>Zoom</span>
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl p-gutter-md">
                      <DialogHeader>
                        <DialogTitle>{product.name}</DialogTitle>
                        <DialogDescription>{activeImage.alt ?? product.name}</DialogDescription>
                      </DialogHeader>
                      <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                        <img
                          src={activeImage.url}
                          alt={activeImage.alt ?? product.name}
                          className="max-h-[70vh] w-full object-contain"
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-gutter-sm">
                  {product.images.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      aria-label={`View image ${idx + 1} of ${product.name}`}
                      aria-pressed={idx === safeImageIndex}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={cn(
                        'aspect-square overflow-hidden rounded-lg border bg-surface-bright transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        idx === safeImageIndex
                          ? 'border-primary ring-1 ring-primary'
                          : 'border-outline-variant hover:border-rose-gold'
                      )}
                    >
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info & Controls */}
            <div className="flex flex-col gap-gutter-md lg:col-span-6">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  to={categoryPath(product.category)}
                  className="font-label text-label-md uppercase tracking-widest text-secondary hover:text-primary"
                >
                  {product.categoryLabel}
                </Link>
                {product.brandName && (
                  <>
                    <span className="text-outline-variant" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant">
                      {product.brandName}
                    </span>
                  </>
                )}
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-label-md text-on-surface-variant">
                  SKU: {activeRawVariant?.sku ?? product.sku}
                </span>
              </div>

              <h1 className="font-headline text-headline-lg-mobile text-on-surface lg:text-headline-lg">
                {product.name}
              </h1>

              {product.reviewCount > 0 && product.reviewAverage !== null && (
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <RatingStars rating={product.reviewAverage} size="md" />
                  <span className="font-label text-label-md text-on-surface-variant">
                    {product.reviewAverage} ({product.reviewCount}{' '}
                    {product.reviewCount === 1 ? 'Review' : 'Reviews'})
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-gutter-sm border-y border-outline-variant py-gutter-md">
                <ProductPrice
                  price={effectivePrice}
                  compareAtPrice={effectiveCompareAt}
                  size="lg"
                />
                {savings > 0 && <Badge variant="sale">Save {formatPrice(savings)}</Badge>}
              </div>

              {product.shortDescription && (
                <p className="font-body text-body-md text-on-surface-variant">
                  {product.shortDescription}
                </p>
              )}

              {/* Live Stock Availability */}
              <div className="flex items-center gap-gutter-xs">
                {variantInStock ? (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 text-success"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md text-success">
                      {availableQty <= lowStockThreshold
                        ? `Low Stock — Only ${availableQty} left`
                        : `In Stock (${availableQty} available)`}
                    </span>
                  </>
                ) : (
                  <>
                    <PackageX
                      className="h-4 w-4 text-error"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md text-error">
                      Currently Out of Stock
                    </span>
                  </>
                )}
              </div>

              {/* Color Variant Selector */}
              {uniqueColors.length > 0 && (
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Color:{' '}
                    <span className="text-on-surface-variant">
                      {activeVariant?.color ?? uniqueColors[0].label}
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {uniqueColors.map((col) => {
                      const active = activeVariant?.color === col.label;
                      return (
                        <button
                          key={col.label}
                          type="button"
                          aria-label={`Select color ${col.label}`}
                          aria-pressed={active}
                          onClick={() => handleSelectColor(col.label)}
                          className={cn(
                            'inline-flex items-center gap-gutter-xs rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer',
                            active
                              ? 'border-primary bg-primary-container text-on-primary-container'
                              : 'border-outline-variant bg-surface-bright text-on-surface hover:border-rose-gold'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-outline-variant"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span>{col.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Variant Selector */}
              {uniqueSizes.length > 0 && (
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Size / Option:{' '}
                    <span className="text-on-surface-variant">
                      {activeVariant?.size ?? uniqueSizes[0]}
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {uniqueSizes.map((size) => {
                      const active = activeVariant?.size === size;
                      const matching = product.variants.find(
                        (v) => v.size === size && v.color === activeVariant?.color
                      );
                      const disabledOption = matching ? !matching.inStock : false;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={disabledOption}
                          aria-pressed={active}
                          onClick={() => handleSelectSize(size)}
                          className={cn(
                            'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
                            active
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary'
                          )}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Variant Selector fallback when variant has neither color nor size */}
              {product.variants.length > 0 &&
                uniqueColors.length === 0 &&
                uniqueSizes.length === 0 && (
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Option</span>
                    <div className="flex flex-wrap gap-gutter-sm">
                      {product.variants.map((variant) => (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={!variant.inStock}
                          aria-pressed={activeVariant?.id === variant.id}
                          onClick={() => {
                            setSelectedVariantId(variant.id);
                            setQuantity(1);
                          }}
                          className={cn(
                            'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors cursor-pointer disabled:opacity-45',
                            activeVariant?.id === variant.id
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary'
                          )}
                        >
                          {variant.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* Actions or Restock Notify UI */}
              {variantInStock ? (
                <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <QuantitySelector
                      value={Math.min(quantity, maxOrderQty)}
                      onChange={setQuantity}
                      min={1}
                      max={maxOrderQty}
                    />
                    <div className="min-w-[160px] flex-1">
                      <AddToCartButton
                        variant="default"
                        size="lg"
                        inStock={variantInStock}
                        onAdd={handleAddToCart}
                        className="h-10 sm:h-12"
                      />
                    </div>
                    <WishlistButton
                      isWishlisted={isWishlisted}
                      onToggle={() => toggleWishlist(product.id)}
                      className="h-10 w-10 sm:h-12 sm:w-12"
                    />
                  </div>
                  <Button type="button" variant="outline" size="lg" onClick={handleBuyNow}>
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Buy Now (Go to Bag)</span>
                  </Button>
                  <p className="font-label text-label-md text-on-surface-variant">
                    Your bag syncs automatically to your account when signed in. Checkout &amp;
                    payments arrive in Phases 08–09.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container-low p-gutter-lg">
                  <p className="font-body text-body-md text-on-surface-variant">
                    This piece is currently out of stock. Leave your email to preview the restock
                    notification UI (server alerts arrive in a later phase).
                  </p>
                  <form
                    onSubmit={handleNotifySubmit}
                    className="flex flex-col gap-gutter-sm sm:flex-row"
                  >
                    <Input
                      type="email"
                      required
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Restock notification email"
                    />
                    <Button type="submit" className="shrink-0">
                      <Bell className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span>Notify Me</span>
                    </Button>
                  </form>
                  {notifySubmitted && (
                    <p role="status" className="font-label text-label-md text-success">
                      Recorded locally as a UI preview.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {/* Product Information Tabs + Real Reviews */}
      <SectionWrapper surface="bright" spacing="lg" bordered>
        <Container>
          <Tabs defaultValue="details">
            <TabsList>
              <TabsTrigger value="details">Product Information</TabsTrigger>
              <TabsTrigger value="reviews">Customer Reviews ({reviews.length})</TabsTrigger>
              <TabsTrigger value="shipping">Shipping &amp; Returns</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-gutter-md">
              <p className="max-w-prose font-body text-body-md text-on-surface-variant whitespace-pre-line">
                {product.description ||
                  product.shortDescription ||
                  'Detailed product notes will be updated by our boutique team soon.'}
              </p>
              <dl className="grid max-w-2xl grid-cols-1 gap-gutter-sm rounded-lg border border-outline-variant bg-surface p-gutter-md sm:grid-cols-2">
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Category</dt>
                  <dd className="font-title text-title-md text-on-surface">
                    {product.parentCategoryName
                      ? `${product.parentCategoryName} / ${product.categoryLabel}`
                      : product.categoryLabel}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">SKU</dt>
                  <dd className="font-mono text-title-md text-on-surface">
                    {activeRawVariant?.sku ?? product.sku}
                  </dd>
                </div>
                {product.brandName && (
                  <div>
                    <dt className="font-label text-label-md text-on-surface-variant">Brand</dt>
                    <dd className="font-title text-title-md text-on-surface">
                      {product.brandName}
                    </dd>
                  </div>
                )}
                {product.tags.length > 0 && (
                  <div>
                    <dt className="font-label text-label-md text-on-surface-variant">Tags</dt>
                    <dd className="flex flex-wrap gap-1 pt-0.5">
                      {product.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </TabsContent>

            <TabsContent value="reviews" className="space-y-gutter-md">
              {reviews.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  No approved customer reviews yet. Verified reviews will appear here after orders
                  are completed.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-lg border border-outline-variant bg-surface p-gutter-md"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-xs">
                          <RatingStars rating={review.rating} size="sm" />
                          {review.isVerifiedPurchase && (
                            <Badge variant="status">Verified Purchase</Badge>
                          )}
                        </div>
                        <span className="font-label text-label-sm text-on-surface-variant">
                          {new Date(review.createdAt).toLocaleDateString('en-BD', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      {review.title && (
                        <h3 className="mt-2 font-title text-title-md text-on-surface">
                          {review.title}
                        </h3>
                      )}
                      {review.comment && (
                        <p className="mt-1 font-body text-body-md text-on-surface-variant">
                          {review.comment}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="shipping" className="space-y-gutter-sm">
              <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                Delivery rates and timelines across Bangladesh are documented in our{' '}
                <Link to={ROUTES.shippingPolicy} className="text-primary hover:underline">
                  Shipping Policy
                </Link>
                . Returns and hygiene rules are detailed in our{' '}
                <Link to={ROUTES.returnPolicy} className="text-primary hover:underline">
                  Return Policy
                </Link>
                .
              </p>
            </TabsContent>
          </Tabs>
        </Container>
      </SectionWrapper>

      {/* Related Products */}
      {related.length > 0 && (
        <SectionWrapper surface="default" spacing="lg">
          <Container>
            <SectionHeading
              eyebrow="You May Also Love"
              title="Related Products"
              action={
                <Button asChild variant="outline">
                  <Link to={ROUTES.products}>View All</Link>
                </Button>
              }
            />
            <div className="grid grid-cols-2 items-stretch gap-gutter-md lg:grid-cols-4 lg:gap-gutter-lg">
              {related.map((item) => {
                const badge = getProductBadge(item);
                const wished = wishlistItems.some((w) => w.productId === item.id);
                return (
                  <ProductCard
                    key={item.id}
                    title={item.name}
                    price={item.price}
                    compareAtPrice={item.compareAtPrice}
                    imageUrl={item.images[0]?.url}
                    imageAlt={item.images[0]?.alt ?? item.name}
                    to={productPath(item.slug)}
                    badge={badge?.kind}
                    badgeLabel={badge?.label}
                    inStock={item.availability !== 'out_of_stock'}
                    isWishlisted={wished}
                    onToggleWishlist={() => toggleWishlist(item.id)}
                    onAddToCart={() => addItem(item)}
                  />
                );
              })}
            </div>
          </Container>
        </SectionWrapper>
      )}
    </>
  );
}
