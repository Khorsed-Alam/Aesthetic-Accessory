import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SearchX, SlidersHorizontal } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { FilterSidebar } from '@/components/product/FilterSidebar';
import { ProductCard } from '@/components/product/ProductCard';
import { QuickViewDialog } from '@/components/product/QuickViewDialog';
import { SortDropdown } from '@/components/product/SortDropdown';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { useAvailableColors, useCategories } from '@/hooks/useCatalog';
import { categoryPath, productPath, ROUTES } from '@/lib/constants';
import { getProductBadge } from '@/lib/product-utils';
import { cn } from '@/lib/utils';
import type { LiveProduct } from '@/services/catalog.mapper';
import { fetchStorefrontProducts, type CatalogQueryParams } from '@/services/catalog.service';
import { useCartStore, useWishlistStore } from '@/stores';

const PAGE_SIZE = 12;
const MAX_PRICE = 5000;

export interface CollectionPageProps {
  presetSlug?: string;
}

interface CollectionMeta {
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  bannerImage: string;
  bannerAlt: string;
  query: Partial<CatalogQueryParams>;
}

const PRESET_COLLECTIONS: Record<string, CollectionMeta> = {
  women: {
    eyebrow: "Women's Boutique",
    title: "Women's Accessories",
    subtitle: 'Everyday Grace & Timeless Sparkle',
    description:
      'Discover curated necklaces, earrings, bracelets, hair accessories, and elegant bags from our live catalog.',
    bannerImage: '/images/stitch/stitch-01.png',
    bannerAlt: "Women's rose-gold jewelry and pearl accessories",
    query: { audience: 'women' },
  },
  kids: {
    eyebrow: 'Little Treasures',
    title: 'Kids Collection',
    subtitle: 'Gentle, Playful & Gift-Ready Pieces',
    description:
      'Explore hair clips, satin bows, headbands, jewelry sets, and mini bags styled for joyful little moments.',
    bannerImage: '/images/stitch/stitch-07.png',
    bannerAlt: 'Playful pastel hair clips and kids accessories',
    query: { audience: 'kids' },
  },
  'new-arrivals': {
    eyebrow: 'Just Landed',
    title: 'New Arrivals',
    subtitle: 'Fresh Additions to Aesthetic Accessory',
    description: 'Browse our newest active pieces added straight to the storefront.',
    bannerImage: '/images/stitch/stitch-02.png',
    bannerAlt: 'New arrival accessories showcase',
    query: { newArrivalOnly: true, sortBy: 'newest' },
  },
  'best-sellers': {
    eyebrow: 'Customer Favorites',
    title: 'Best Sellers',
    subtitle: 'Most-Loved Designs',
    description: 'Featured favorites curated across our active Women, Kids, and Gift Set lines.',
    bannerImage: '/images/stitch/stitch-03.png',
    bannerAlt: 'Best-selling jewelry and accessories',
    query: { bestSellerOnly: true, sortBy: 'bestselling' },
  },
  offers: {
    eyebrow: 'Special Pricing',
    title: 'Special Offers',
    subtitle: 'Curated Markdowns & Value Sets',
    description: 'Explore active products currently marked down below their compare-at price.',
    bannerImage: '/images/stitch/stitch-04.png',
    bannerAlt: 'Special offers and gift boxes',
    query: { onSaleOnly: true },
  },
};

/**
 * Single reusable Collection & Category page connected live to Supabase.
 */
export function CollectionPage({ presetSlug }: CollectionPageProps) {
  const params = useParams<{ slug?: string }>();
  const activeSlug = presetSlug ?? params.slug ?? '';

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, MAX_PRICE]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(activeSlug === 'offers');
  const [sortBy, setSortBy] = useState<NonNullable<CatalogQueryParams['sortBy']>>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<LiveProduct | null>(null);

  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const categoriesQuery = useCategories();
  const colorsQuery = useAvailableColors();
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);

  const matchedCategory = useMemo(
    () => categories.find((c) => c.slug === activeSlug) ?? null,
    [categories, activeSlug]
  );

  const preset = PRESET_COLLECTIONS[activeSlug] ?? null;

  const meta: CollectionMeta | null = preset
    ? preset
    : matchedCategory
      ? {
          eyebrow:
            matchedCategory.category_type === 'kids'
              ? 'Kids Category'
              : matchedCategory.category_type === 'women'
                ? 'Women Category'
                : 'Category',
          title: matchedCategory.name,
          subtitle: 'Curated Selection',
          description:
            matchedCategory.description ??
            `Browse all active products under ${matchedCategory.name}.`,
          bannerImage:
            matchedCategory.image_url ||
            (matchedCategory.category_type === 'kids'
              ? '/images/stitch/stitch-07.png'
              : '/images/stitch/stitch-01.png'),
          bannerAlt: matchedCategory.name,
          query: { categorySlugs: [matchedCategory.slug] },
        }
      : null;

  const queryParams: CatalogQueryParams = {
    ...meta?.query,
    categorySlugs: selectedCategories.length > 0 ? selectedCategories : meta?.query.categorySlugs,
    colors: selectedColors.length > 0 ? selectedColors : undefined,
    minPrice: priceRange[0] > 0 ? priceRange[0] : undefined,
    maxPrice: priceRange[1] < MAX_PRICE ? priceRange[1] : undefined,
    inStockOnly,
    onSaleOnly: meta?.query.onSaleOnly || onSaleOnly,
    sortBy,
    page: currentPage,
    pageSize: PAGE_SIZE,
  };

  const productsQuery = useQuery({
    queryKey: ['catalog', 'collection', activeSlug, queryParams],
    queryFn: () => fetchStorefrontProducts(queryParams),
    enabled: Boolean(meta),
    placeholderData: (prev) => prev,
  });

  if (categoriesQuery.isLoading) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <LoadingState label="Loading collection…" />
        </Container>
      </SectionWrapper>
    );
  }

  if (!meta) {
    return (
      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <EmptyState
            icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
            title="Collection Not Found"
            description="We could not find an active category or collection matching that link."
            action={
              <Button asChild>
                <Link to={ROUTES.products}>Browse All Accessories</Link>
              </Button>
            }
          />
        </Container>
      </SectionWrapper>
    );
  }

  const products = productsQuery.data?.items ?? [];
  const totalCount = productsQuery.data?.total ?? 0;
  const totalPages = productsQuery.data?.totalPages ?? 1;

  const subCategories = matchedCategory
    ? categories.filter((c) => c.parent_id === (matchedCategory.parent_id ?? matchedCategory.id))
    : preset?.query.audience
      ? categories.filter((c) => c.category_type === preset.query.audience && c.parent_id !== null)
      : categories.filter((c) => c.parent_id === null);

  const colorOptions = (colorsQuery.data ?? []).map((color) => ({ value: color, label: color }));
  const filterCatOptions = subCategories.map((c) => ({ value: c.slug, label: c.name }));

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedColors([]);
    setPriceRange([0, MAX_PRICE]);
    setInStockOnly(false);
    setOnSaleOnly(activeSlug === 'offers');
    setCurrentPage(1);
  };

  const filterControls = (
    <div className="flex flex-col gap-gutter-md">
      <FilterSidebar
        categories={filterCatOptions}
        selectedCategories={selectedCategories}
        onToggleCategory={(val) => {
          setSelectedCategories((prev) =>
            prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
          );
          setCurrentPage(1);
        }}
        colors={colorOptions}
        selectedColors={selectedColors}
        onToggleColor={
          colorOptions.length > 0
            ? (val) => {
                setSelectedColors((prev) =>
                  prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
                );
                setCurrentPage(1);
              }
            : undefined
        }
        priceRange={priceRange}
        maxPrice={MAX_PRICE}
        onPriceRangeChange={(next) => {
          setPriceRange(next);
          setCurrentPage(1);
        }}
        onClearAll={clearAllFilters}
      />
      <div className="rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg">
        <p className="mb-gutter-sm font-label text-label-lg text-on-surface">
          Availability &amp; Offers
        </p>
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <Checkbox
              id={`col-instock-${activeSlug}`}
              checked={inStockOnly}
              onCheckedChange={(checked) => {
                setInStockOnly(Boolean(checked));
                setCurrentPage(1);
              }}
            />
            <Label htmlFor={`col-instock-${activeSlug}`} className="cursor-pointer font-body">
              In Stock Only
            </Label>
          </div>
          {activeSlug !== 'offers' && (
            <div className="flex items-center gap-gutter-sm">
              <Checkbox
                id={`col-sale-${activeSlug}`}
                checked={onSaleOnly}
                onCheckedChange={(checked) => {
                  setOnSaleOnly(Boolean(checked));
                  setCurrentPage(1);
                }}
              />
              <Label htmlFor={`col-sale-${activeSlug}`} className="cursor-pointer font-body">
                On Sale Only
              </Label>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <SectionWrapper surface="blush" spacing="none" className="border-b border-outline-variant">
        <Container className="flex flex-col gap-gutter-md py-gutter-xl">
          <Breadcrumb items={[{ label: 'Home', to: ROUTES.home }, { label: meta.title }]} />
          <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
            <div className="flex flex-col items-start gap-gutter-sm lg:col-span-7">
              <span className="font-label text-label-md uppercase tracking-widest text-secondary">
                {meta.eyebrow}
              </span>
              <h1 className="font-headline text-display-lg-mobile text-on-surface text-balance lg:text-headline-lg">
                {meta.title}
              </h1>
              <p className="font-title text-title-lg text-primary">{meta.subtitle}</p>
              <p className="max-w-prose font-body text-body-md text-on-surface-variant">
                {meta.description}
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-bright shadow-[var(--shadow-ambient)] lg:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={meta.bannerImage}
                  alt={meta.bannerAlt}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </SectionWrapper>

      {subCategories.length > 0 && (
        <SectionWrapper surface="default" spacing="sm" className="border-b border-outline-variant">
          <Container>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <Link
                to={ROUTES.products}
                className="rounded-full border border-outline-variant bg-surface-bright px-gutter-md py-gutter-xs font-label text-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
              >
                All Accessories
              </Link>
              {subCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={categoryPath(cat.slug)}
                  className={cn(
                    'rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors',
                    activeSlug === cat.slug
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant bg-surface-bright text-on-surface hover:border-primary hover:text-primary'
                  )}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </Container>
        </SectionWrapper>
      )}

      <SectionWrapper surface="default" spacing="lg">
        <Container>
          <div className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Drawer open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
                <DrawerTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="lg:hidden">
                    <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Filters</span>
                  </Button>
                </DrawerTrigger>
                <DrawerContent side="left" className="overflow-y-auto p-gutter-md">
                  <DrawerHeader className="px-0 pt-0">
                    <DrawerTitle>Filter Collection</DrawerTitle>
                    <DrawerDescription>Refine {meta.title} products.</DrawerDescription>
                  </DrawerHeader>
                  <div className="pt-gutter-md">{filterControls}</div>
                </DrawerContent>
              </Drawer>
              <p className="font-label text-label-md text-on-surface-variant tabular-nums">
                Showing {products.length} of {totalCount}{' '}
                {totalCount === 1 ? 'product' : 'products'}
              </p>
            </div>
            <SortDropdown
              value={sortBy}
              onChange={(next) => {
                setSortBy(next as NonNullable<CatalogQueryParams['sortBy']>);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
            <div className="hidden lg:col-span-3 lg:block">{filterControls}</div>
            <div className="lg:col-span-9">
              {productsQuery.isError ? (
                <ErrorState
                  title="Could Not Load Products"
                  description="We had trouble fetching this collection. Please try again."
                  onRetry={() => void productsQuery.refetch()}
                />
              ) : productsQuery.isLoading ? (
                <LoadingState label="Loading products…" />
              ) : products.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 items-stretch gap-gutter-md md:grid-cols-3 lg:gap-gutter-lg">
                    {products.map((product) => {
                      const badge = getProductBadge(product);
                      const wished = wishlistItems.some((item) => item.productId === product.id);
                      return (
                        <ProductCard
                          key={product.id}
                          title={product.name}
                          price={product.price}
                          compareAtPrice={product.compareAtPrice}
                          imageUrl={product.images[0]?.url}
                          imageAlt={product.images[0]?.alt ?? product.name}
                          to={productPath(product.slug)}
                          badge={badge?.kind}
                          badgeLabel={badge?.label}
                          rating={
                            product.reviewCount > 0
                              ? (product.reviewAverage ?? undefined)
                              : undefined
                          }
                          reviewCount={product.reviewCount > 0 ? product.reviewCount : undefined}
                          inStock={product.availability !== 'out_of_stock'}
                          isWishlisted={wished}
                          onToggleWishlist={() => toggleWishlist(product.id)}
                          onAddToCart={() => addItem(product)}
                          onQuickView={() => setQuickViewProduct(product)}
                        />
                      );
                    })}
                  </div>
                  {totalPages > 1 && (
                    <div className="mt-gutter-xl">
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => {
                          setCurrentPage(page);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
                  title="No matching products found"
                  description="No active products match this collection or filter yet."
                  action={
                    <Button type="button" variant="outline" onClick={clearAllFilters}>
                      Reset Filters
                    </Button>
                  }
                />
              )}
            </div>
          </div>
        </Container>
      </SectionWrapper>

      <QuickViewDialog product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </>
  );
}
