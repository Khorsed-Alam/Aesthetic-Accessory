import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SearchX, SlidersHorizontal, X } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { FilterSidebar } from '@/components/product/FilterSidebar';
import { ProductCard } from '@/components/product/ProductCard';
import { QuickViewDialog } from '@/components/product/QuickViewDialog';
import { SearchBar } from '@/components/product/SearchBar';
import { SortDropdown } from '@/components/product/SortDropdown';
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
import { useAvailableColors, useCategories, useProductTags } from '@/hooks/useCatalog';
import { productPath, ROUTES } from '@/lib/constants';
import { getProductBadge } from '@/lib/product-utils';
import type { LiveProduct } from '@/services/catalog.mapper';
import { fetchStorefrontProducts, type CatalogQueryParams } from '@/services/catalog.service';
import { useCartStore, useWishlistStore } from '@/stores';

const PAGE_SIZE = 12;
const MAX_PRICE = 5000;

const AUDIENCE_OPTIONS: Array<{ value: 'women' | 'kids' | 'general'; label: string }> = [
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'general', label: 'Gift Sets & General' },
];

/**
 * Live Supabase Product Listing page backed by `public.storefront_products`.
 * Uses server-side pagination, filtering, sorting, and keyword/SKU search.
 */
export function ProductListingPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedAudience, setSelectedAudience] = useState<'women' | 'kids' | 'general' | null>(
    null
  );
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, MAX_PRICE]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<NonNullable<CatalogQueryParams['sortBy']>>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<LiveProduct | null>(null);

  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const categoriesQuery = useCategories();
  const colorsQuery = useAvailableColors();
  const tagsQuery = useProductTags();

  const categoryFilterOptions = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((cat) => ({
        value: cat.slug,
        label: cat.parent_id ? `— ${cat.name}` : cat.name,
      })),
    [categoriesQuery.data]
  );

  const colorFilterOptions = useMemo(
    () =>
      (colorsQuery.data ?? []).map((color) => ({
        value: color,
        label: color,
      })),
    [colorsQuery.data]
  );

  const queryParams: CatalogQueryParams = {
    search: debouncedSearch || undefined,
    categorySlugs: selectedCategories.length > 0 ? selectedCategories : undefined,
    audience: selectedAudience ?? undefined,
    colors: selectedColors.length > 0 ? selectedColors : undefined,
    tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
    minPrice: priceRange[0] > 0 ? priceRange[0] : undefined,
    maxPrice: priceRange[1] < MAX_PRICE ? priceRange[1] : undefined,
    inStockOnly,
    onSaleOnly,
    sortBy,
    page: currentPage,
    pageSize: PAGE_SIZE,
  };

  const productsQuery = useQuery({
    queryKey: ['catalog', 'products', queryParams],
    queryFn: () => fetchStorefrontProducts(queryParams),
    placeholderData: (prev) => prev,
  });

  const products = productsQuery.data?.items ?? [];
  const totalCount = productsQuery.data?.total ?? 0;
  const totalPages = productsQuery.data?.totalPages ?? 1;

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    selectedCategories.length > 0 ||
    Boolean(selectedAudience) ||
    selectedColors.length > 0 ||
    selectedTagIds.length > 0 ||
    priceRange[0] > 0 ||
    priceRange[1] < MAX_PRICE ||
    inStockOnly ||
    onSaleOnly;

  const toggleCategory = (value: string) => {
    setSelectedCategories((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
    setCurrentPage(1);
  };

  const toggleColor = (value: string) => {
    setSelectedColors((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
    setCurrentPage(1);
  };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
    setCurrentPage(1);
  };

  const clearAll = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategories([]);
    setSelectedAudience(null);
    setSelectedColors([]);
    setSelectedTagIds([]);
    setPriceRange([0, MAX_PRICE]);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setCurrentPage(1);
  };

  const filterPanel = (
    <div className="flex flex-col gap-gutter-md">
      {/* Audience / Gender Filter (backed by `categories.category_type`) */}
      <div className="rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg">
        <p className="mb-gutter-sm font-label text-label-lg text-on-surface">Shop For</p>
        <div className="flex flex-wrap gap-gutter-xs">
          {AUDIENCE_OPTIONS.map((opt) => {
            const active = selectedAudience === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedAudience(active ? null : opt.value);
                  setCurrentPage(1);
                }}
                className={
                  active
                    ? 'rounded-full border border-primary bg-primary px-3 py-1 font-label text-label-md text-on-primary cursor-pointer'
                    : 'rounded-full border border-outline-variant bg-surface px-3 py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer'
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <FilterSidebar
        categories={categoryFilterOptions}
        selectedCategories={selectedCategories}
        onToggleCategory={toggleCategory}
        colors={colorFilterOptions}
        selectedColors={selectedColors}
        onToggleColor={colorFilterOptions.length > 0 ? toggleColor : undefined}
        priceRange={priceRange}
        maxPrice={MAX_PRICE}
        onPriceRangeChange={(next) => {
          setPriceRange(next);
          setCurrentPage(1);
        }}
        onClearAll={clearAll}
      />

      {(tagsQuery.data ?? []).length > 0 && (
        <div className="rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg">
          <p className="mb-gutter-sm font-label text-label-lg text-on-surface">Highlights</p>
          <div className="flex flex-wrap gap-gutter-xs">
            {(tagsQuery.data ?? []).map((tag) => {
              const active = selectedTagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag.id)}
                  className={
                    active
                      ? 'rounded-full border border-primary bg-primary-container px-3 py-1 font-label text-label-md text-on-primary-container cursor-pointer'
                      : 'rounded-full border border-outline-variant bg-surface px-3 py-1 font-label text-label-md text-on-surface hover:border-primary cursor-pointer'
                  }
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg">
        <p className="mb-gutter-sm font-label text-label-lg text-on-surface">
          Availability &amp; Offers
        </p>
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <Checkbox
              id="listing-in-stock"
              checked={inStockOnly}
              onCheckedChange={(checked) => {
                setInStockOnly(Boolean(checked));
                setCurrentPage(1);
              }}
            />
            <Label htmlFor="listing-in-stock" className="cursor-pointer font-body">
              In Stock Only
            </Label>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Checkbox
              id="listing-on-sale"
              checked={onSaleOnly}
              onCheckedChange={(checked) => {
                setOnSaleOnly(Boolean(checked));
                setCurrentPage(1);
              }}
            />
            <Label htmlFor="listing-on-sale" className="cursor-pointer font-body">
              On Sale Only
            </Label>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="All Accessories"
        subtitle="Explore our live collection of necklaces, earrings, bracelets, hair accessories, and thoughtful gift sets."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'All Accessories' }]}
        meta={
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {productsQuery.isLoading
              ? 'Loading catalog…'
              : `Showing ${products.length} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`}
          </span>
        }
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container>
          {/* Toolbar */}
          <div className="mb-gutter-lg flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
              <Drawer open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
                <DrawerTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="lg:hidden">
                    <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Filters</span>
                  </Button>
                </DrawerTrigger>
                <DrawerContent side="left" className="overflow-y-auto p-gutter-md">
                  <DrawerHeader className="px-0 pt-0">
                    <DrawerTitle>Filter Accessories</DrawerTitle>
                    <DrawerDescription>
                      Narrow live catalog results by audience, category, price, or availability.
                    </DrawerDescription>
                  </DrawerHeader>
                  <div className="pt-gutter-md">{filterPanel}</div>
                </DrawerContent>
              </Drawer>

              <div className="w-full max-w-sm">
                <SearchBar
                  value={searchInput}
                  onChange={setSearchInput}
                  onSearch={(val) => {
                    setSearchInput(val);
                    setDebouncedSearch(val.trim());
                    setCurrentPage(1);
                  }}
                  placeholder="Search by name, SKU, or style…"
                  ariaLabel="Search products by name or SKU"
                />
              </div>
            </div>

            <SortDropdown
              value={sortBy}
              onChange={(next) => {
                setSortBy(next as NonNullable<CatalogQueryParams['sortBy']>);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mb-gutter-lg flex flex-wrap items-center gap-gutter-xs">
              {selectedAudience && (
                <button
                  type="button"
                  onClick={() => setSelectedAudience(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-bright px-gutter-sm py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                >
                  <span>
                    {AUDIENCE_OPTIONS.find((a) => a.value === selectedAudience)?.label ??
                      selectedAudience}
                  </span>
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              {selectedCategories.map((cat) => {
                const label = (categoriesQuery.data ?? []).find((c) => c.slug === cat)?.name ?? cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-bright px-gutter-sm py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                  >
                    <span>{label}</span>
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                );
              })}
              {selectedColors.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => toggleColor(col)}
                  className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-bright px-gutter-sm py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                >
                  <span>{col}</span>
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              ))}
              {inStockOnly && (
                <button
                  type="button"
                  onClick={() => setInStockOnly(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-bright px-gutter-sm py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                >
                  <span>In Stock Only</span>
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              {onSaleOnly && (
                <button
                  type="button"
                  onClick={() => setOnSaleOnly(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-bright px-gutter-sm py-1 font-label text-label-md text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                >
                  <span>On Sale Only</span>
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAll}
                className="px-gutter-xs font-label text-label-md text-primary hover:underline cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
            <div className="hidden lg:col-span-3 lg:block">{filterPanel}</div>

            <div className="lg:col-span-9">
              {productsQuery.isError ? (
                <ErrorState
                  title="Could Not Load Products"
                  description="We had trouble reaching our product catalog. Please try again in a moment."
                  onRetry={() => void productsQuery.refetch()}
                />
              ) : productsQuery.isLoading ? (
                <LoadingState label="Loading accessories…" />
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
                  title="No matching accessories"
                  description="Try adjusting or clearing your filters to explore all available products."
                  action={
                    <Button type="button" variant="outline" onClick={clearAll}>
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
