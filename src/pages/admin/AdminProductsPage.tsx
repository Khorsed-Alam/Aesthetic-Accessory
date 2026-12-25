import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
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
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { adminProductEditPath, productPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProductKpis,
  fetchAdminProducts,
  mapAdminCatalogError,
  toggleAdminProductStatus,
  type AdminProductQueryParams,
} from '@/services/admin-product.service';
import type { LiveProduct } from '@/services/catalog.mapper';

const PAGE_SIZE = 10;

/**
 * Admin Product Management Dashboard & List (`/admin`, `/admin/products`).
 * Protected by `<AdminRoute />` + PostgreSQL RLS (`is_admin_or_staff()`).
 */
export function AdminProductsPage() {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<NonNullable<AdminProductQueryParams['status']>>('all');
  const [stock, setStock] = useState<NonNullable<AdminProductQueryParams['stock']>>('all');
  const [sortBy, setSortBy] = useState<NonNullable<AdminProductQueryParams['sortBy']>>('newest');
  const [page, setPage] = useState(1);

  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LiveProduct | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const kpisQuery = useQuery({
    queryKey: ['admin', 'products', 'kpis'],
    queryFn: fetchAdminProductKpis,
  });

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: fetchAdminCategories,
  });

  const queryParams: AdminProductQueryParams = {
    search: debouncedSearch || undefined,
    categoryId: categoryId || undefined,
    status,
    stock,
    sortBy,
    page,
    pageSize: PAGE_SIZE,
  };

  const listQuery = useQuery({
    queryKey: ['admin', 'products', 'list', queryParams],
    queryFn: () => fetchAdminProducts(queryParams),
    placeholderData: (prev) => prev,
  });

  const invalidateCatalog = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
    ]);
  };

  const handleToggleStatus = async (product: LiveProduct) => {
    setBusyId(product.id);
    setFeedback(null);
    try {
      await toggleAdminProductStatus(product.id, !product.isActive);
      await invalidateCatalog();
      setFeedback({
        kind: 'ok',
        text: `${product.name} is now ${!product.isActive ? 'Active (visible)' : 'Draft (hidden)'}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    setFeedback(null);
    try {
      await deleteAdminProduct(pendingDelete);
      await invalidateCatalog();
      setFeedback({ kind: 'ok', text: `Deleted “${pendingDelete.name}”.` });
      setPendingDelete(null);
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const kpis = kpisQuery.data;
  const products = listQuery.data?.items ?? [];
  const totalPages = listQuery.data?.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Product Catalog</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage products, visibility, variants, images, and inventory backed by live Supabase
            RLS.
          </p>
        </div>
        <Button asChild>
          <Link to={ROUTES.adminProductNew}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Add Product</span>
          </Link>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-5">
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label text-label-md">Total</span>
            <Package className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-1 font-headline text-headline-sm text-on-surface tabular-nums">
            {kpis ? kpis.total : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label text-label-md">Active</span>
            <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-1 font-headline text-headline-sm text-on-surface tabular-nums">
            {kpis ? kpis.active : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label text-label-md">Draft / Hidden</span>
            <EyeOff className="h-4 w-4 text-secondary" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-1 font-headline text-headline-sm text-on-surface tabular-nums">
            {kpis ? kpis.draft : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label text-label-md">Out of Stock</span>
            <PackageX className="h-4 w-4 text-error" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-1 font-headline text-headline-sm text-on-surface tabular-nums">
            {kpis ? kpis.outOfStock : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-md">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label text-label-md">Low Stock</span>
            <AlertTriangle className="h-4 w-4 text-warning" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-1 font-headline text-headline-sm text-on-surface tabular-nums">
            {kpis ? kpis.lowStock : '—'}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={
            feedback.kind === 'ok'
              ? 'rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
          }
        >
          {feedback.text}
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="grid grid-cols-1 gap-gutter-sm rounded-xl border border-outline-variant bg-surface-bright p-gutter-md md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, SKU, or slug…"
            aria-label="Search admin products"
            className="pl-9"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface md:col-span-2"
        >
          <option value="">All Categories</option>
          {(categoriesQuery.data ?? []).map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.parent_id ? `— ${cat.name}` : cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as NonNullable<AdminProductQueryParams['status']>);
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface md:col-span-2"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft / Hidden</option>
        </select>

        <select
          aria-label="Filter by stock"
          value={stock}
          onChange={(e) => {
            setStock(e.target.value as NonNullable<AdminProductQueryParams['stock']>);
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface md:col-span-2"
        >
          <option value="all">All Stock</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as NonNullable<AdminProductQueryParams['sortBy']>);
            setPage(1);
          }}
          className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface md:col-span-2"
        >
          <option value="newest">Newest</option>
          <option value="name-asc">Name: A–Z</option>
          <option value="price-asc">Price: Low–High</option>
          <option value="price-desc">Price: High–Low</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-bright">
        {listQuery.isLoading ? (
          <div className="p-gutter-xl">
            <LoadingState label="Loading products…" />
          </div>
        ) : listQuery.isError ? (
          <div className="p-gutter-xl">
            <ErrorState
              title="Could Not Load Products"
              description={mapAdminCatalogError(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
            />
          </div>
        ) : products.length === 0 ? (
          <div className="p-gutter-xl">
            <EmptyState
              icon={<Package className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />}
              title="No Products Found"
              description="Try clearing filters or add a new accessory to start building your catalog."
              action={
                <Button asChild>
                  <Link to={ROUTES.adminProductNew}>Add Product</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low font-label text-label-md text-on-surface-variant">
                <tr>
                  <th className="px-gutter-md py-gutter-sm">Product</th>
                  <th className="px-gutter-md py-gutter-sm">SKU</th>
                  <th className="px-gutter-md py-gutter-sm">Category</th>
                  <th className="px-gutter-md py-gutter-sm">Price</th>
                  <th className="px-gutter-md py-gutter-sm">Stock</th>
                  <th className="px-gutter-md py-gutter-sm">Status</th>
                  <th className="px-gutter-md py-gutter-sm text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-md">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-surface-container-low/40">
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                          <ProductImage
                            src={product.images[0]?.url}
                            alt={product.name}
                            aspect="square"
                            zoomOnHover={false}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[240px] truncate font-title text-title-md text-on-surface">
                            {product.name}
                          </p>
                          <p className="max-w-[240px] truncate font-label text-label-sm text-on-surface-variant">
                            /{product.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-label-md text-on-surface-variant">
                      {product.sku}
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-on-surface-variant">
                      {product.categoryLabel}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-on-surface tabular-nums">
                      {formatPrice(product.price)}
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="ml-1 text-label-sm text-on-surface-variant line-through">
                          {formatPrice(product.compareAtPrice)}
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <Badge
                        variant={
                          product.availability === 'out_of_stock'
                            ? 'error'
                            : product.availability === 'low_stock'
                              ? 'warning'
                              : 'status'
                        }
                      >
                        {product.availableQuantity} in stock
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <Badge variant={product.isActive ? 'status' : 'outline'}>
                        {product.isActive ? 'Active' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="flex items-center justify-end gap-1">
                        {product.isActive && (
                          <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            aria-label={`View ${product.name} on storefront`}
                          >
                            <Link to={productPath(product.slug)} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                            </Link>
                          </Button>
                        )}
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Link to={adminProductEditPath(product.id)}>
                            <Pencil className="h-4 w-4" strokeWidth={1.5} />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyId === product.id}
                          aria-label={
                            product.isActive
                              ? `Set ${product.name} as draft`
                              : `Publish ${product.name}`
                          }
                          onClick={() => void handleToggleStatus(product)}
                        >
                          {product.isActive ? (
                            <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                          ) : (
                            <Eye className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyId === product.id}
                          aria-label={`Delete ${product.name}`}
                          onClick={() => setPendingDelete(product)}
                          className="text-error hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => (!open ? setPendingDelete(null) : undefined)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product?</DialogTitle>
            <DialogDescription>
              This permanently removes <strong>{pendingDelete?.name}</strong>, its variants,
              inventory rows, and uploaded product images.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-gutter-sm">
            <Button type="button" variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busyId === pendingDelete?.id}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
