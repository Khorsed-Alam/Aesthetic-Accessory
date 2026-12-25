import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SearchX, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductImage } from '@/components/product/ProductImage';
import { SearchBar } from '@/components/product/SearchBar';
import { SortDropdown } from '@/components/product/SortDropdown';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { useCategories } from '@/hooks/useCatalog';
import { categoryPath, productPath, ROUTES } from '@/lib/constants';
import { getProductBadge } from '@/lib/product-utils';
import { formatPrice } from '@/lib/utils';
import {
  fetchSearchSuggestions,
  fetchStorefrontProducts,
  type CatalogQueryParams,
} from '@/services/catalog.service';
import { useCartStore, useWishlistStore } from '@/stores';

const PAGE_SIZE = 12;

/**
 * Live Supabase Search page with server-side keyword/SKU/category search
 * and debounced product suggestions dropdown.
 */
export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeQuery = searchParams.get('q') ?? '';
  const [inputQuery, setInputQuery] = useState(activeQuery);
  const [debouncedSuggest, setDebouncedSuggest] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sortBy, setSortBy] = useState<NonNullable<CatalogQueryParams['sortBy']>>('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const categoriesQuery = useCategories();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSuggest(inputQuery.trim());
    }, 240);
    return () => window.clearTimeout(timer);
  }, [inputQuery]);

  const suggestionsQuery = useQuery({
    queryKey: ['catalog', 'suggestions', debouncedSuggest],
    queryFn: () => fetchSearchSuggestions(debouncedSuggest, 6),
    enabled: debouncedSuggest.length >= 2 && showSuggestions,
  });

  const resultsQuery = useQuery({
    queryKey: ['catalog', 'search', activeQuery, sortBy, currentPage],
    queryFn: () =>
      fetchStorefrontProducts({
        search: activeQuery || undefined,
        sortBy,
        page: currentPage,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: (prev) => prev,
  });

  const applySearch = (raw: string) => {
    const cleaned = raw.trim();
    setInputQuery(raw);
    setShowSuggestions(false);
    setCurrentPage(1);
    if (cleaned) {
      setSearchParams({ q: cleaned });
    } else {
      setSearchParams({});
    }
  };

  const clearSearch = () => {
    setInputQuery('');
    setDebouncedSuggest('');
    setShowSuggestions(false);
    setCurrentPage(1);
    setSearchParams({});
  };

  const results = resultsQuery.data?.items ?? [];
  const totalCount = resultsQuery.data?.total ?? 0;
  const totalPages = resultsQuery.data?.totalPages ?? 1;
  const suggestions = suggestionsQuery.data ?? [];
  const rootCategories = (categoriesQuery.data ?? []).filter((c) => !c.parent_id).slice(0, 4);

  return (
    <>
      <PageHeader
        title={activeQuery ? `Search results for “${activeQuery}”` : 'Search Accessories'}
        subtitle="Search live across product names, SKUs, categories, and descriptions."
        breadcrumbs={[{ label: 'Home', to: ROUTES.home }, { label: 'Search' }]}
      />

      <SectionWrapper surface="default" spacing="lg">
        <Container className="flex flex-col gap-gutter-lg">
          {/* Search Input & Live Suggestions */}
          <div className="relative flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <SearchBar
                  value={inputQuery}
                  onChange={(val) => {
                    setInputQuery(val);
                    setShowSuggestions(true);
                  }}
                  onSearch={applySearch}
                  placeholder="Search necklace, clip, gift box, or SKU (e.g. AA-WMN-001)…"
                />

                {showSuggestions && debouncedSuggest.length >= 2 && (
                  <div
                    role="listbox"
                    aria-label="Search suggestions"
                    className="absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-lg border border-outline-variant bg-surface-bright shadow-[var(--shadow-card-hover)]"
                  >
                    {suggestionsQuery.isLoading ? (
                      <p className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                        Searching…
                      </p>
                    ) : suggestions.length > 0 ? (
                      suggestions.map((item) => (
                        <Link
                          key={item.id}
                          to={productPath(item.slug)}
                          onClick={() => setShowSuggestions(false)}
                          className="flex items-center gap-gutter-sm border-b border-outline-variant/60 px-gutter-md py-gutter-sm last:border-b-0 hover:bg-surface-container-low"
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-surface-container-low">
                            <ProductImage
                              src={item.thumbnailUrl}
                              alt={item.name}
                              aspect="square"
                              zoomOnHover={false}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-title text-label-lg text-on-surface">
                              {item.name}
                            </p>
                            <p className="font-mono text-label-sm text-on-surface-variant">
                              SKU: {item.sku}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-label-md text-primary tabular-nums">
                            {formatPrice(item.price)}
                          </span>
                        </Link>
                      ))
                    ) : (
                      <p className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                        No quick matches for “{debouncedSuggest}”.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {activeQuery && (
                <Button type="button" variant="outline" onClick={clearSearch}>
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Clear Search</span>
                </Button>
              )}
            </div>

            {rootCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">Browse:</span>
                {rootCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={categoryPath(cat.slug)}
                    className="rounded-full border border-outline-variant bg-surface-container-low px-gutter-md py-1 font-label text-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Results */}
          {resultsQuery.isError ? (
            <ErrorState
              title="Search Unavailable"
              description="Could not query the product catalog right now. Please try again."
              onRetry={() => void resultsQuery.refetch()}
            />
          ) : resultsQuery.isLoading ? (
            <LoadingState label="Searching catalog…" />
          ) : results.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <p className="font-label text-label-md text-on-surface-variant tabular-nums">
                  Showing {results.length} of {totalCount} matching{' '}
                  {totalCount === 1 ? 'product' : 'products'}
                </p>
                <SortDropdown
                  value={sortBy}
                  onChange={(next) => {
                    setSortBy(next as NonNullable<CatalogQueryParams['sortBy']>);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 items-stretch gap-gutter-md md:grid-cols-3 lg:grid-cols-4 lg:gap-gutter-lg">
                {results.map((product) => {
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
                        product.reviewCount > 0 ? (product.reviewAverage ?? undefined) : undefined
                      }
                      reviewCount={product.reviewCount > 0 ? product.reviewCount : undefined}
                      inStock={product.availability !== 'out_of_stock'}
                      isWishlisted={wished}
                      onToggleWishlist={() => toggleWishlist(product.id)}
                      onAddToCart={() => addItem(product)}
                    />
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="mt-gutter-xl">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={<SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
              title="No Accessories Matched Your Search"
              description={
                activeQuery
                  ? `We couldn't find any active products matching “${activeQuery}”. Try a shorter term, SKU, or category.`
                  : 'Enter a product name, category, or SKU to search our catalog.'
              }
              action={
                <div className="flex flex-wrap justify-center gap-gutter-sm">
                  <Button type="button" onClick={clearSearch}>
                    Show All Products
                  </Button>
                  <Button asChild variant="outline">
                    <Link to={ROUTES.home}>Back to Home</Link>
                  </Button>
                </div>
              }
            />
          )}
        </Container>
      </SectionWrapper>
    </>
  );
}
