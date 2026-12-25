import { useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { adminProductEditPath, ROUTES } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import {
  productFormSchema,
  slugifyProductName,
  variantFormSchema,
  type ProductFormValues,
  type VariantFormValues,
} from '@/schemas/product.schema';
import {
  createAdminProduct,
  createProductVariant,
  deleteProductImage,
  deleteProductVariant,
  fetchAdminBrands,
  fetchAdminCategories,
  fetchAdminProductById,
  mapAdminCatalogError,
  setPrimaryProductImage,
  updateAdminProduct,
  uploadProductImage,
  validateProductImageFile,
} from '@/services/admin-product.service';
import type { LiveProduct, ProductImageRow } from '@/services/catalog.mapper';

const EMPTY_PRODUCT_VALUES: ProductFormValues = {
  name: '',
  slug: '',
  sku: '',
  shortDescription: '',
  description: '',
  categoryId: '',
  brandId: '',
  price: '',
  compareAtPrice: '',
  costPrice: '',
  stockQuantity: '10',
  lowStockThreshold: '5',
  isActive: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: true,
  metaTitle: '',
  metaDescription: '',
};

const EMPTY_VARIANT_VALUES: VariantFormValues = {
  variantName: '',
  color: '',
  size: '',
  sku: '',
  priceAdjustment: '0',
  stockQuantity: '5',
  lowStockThreshold: '3',
  isActive: true,
};

function toFormValues(product: LiveProduct): ProductFormValues {
  const baseStock =
    product.rawVariants.length > 0
      ? Math.max(
          0,
          product.stockQuantity - product.rawVariants.reduce((sum, v) => sum + v.stockQuantity, 0)
        )
      : product.stockQuantity;
  return {
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    shortDescription: product.shortDescription,
    description: product.description,
    categoryId: product.categoryId ?? '',
    brandId: product.brandId ?? '',
    price: String(product.price),
    compareAtPrice:
      product.compareAtPrice !== null && product.compareAtPrice !== undefined
        ? String(product.compareAtPrice)
        : '',
    costPrice: '',
    stockQuantity: String(baseStock),
    lowStockThreshold: String(product.lowStockThreshold),
    isActive: product.isActive,
    isFeatured: product.featured,
    isBestSeller: product.bestSeller,
    isNewArrival: product.newArrival,
    metaTitle: product.metaTitle ?? '',
    metaDescription: product.metaDescription ?? '',
  };
}

/**
 * Admin Add / Edit Product form (`/admin/products/new` and `/admin/products/:id/edit`).
 * Integrates live `product-images` Storage bucket upload, variants, inventory, and RLS checks.
 */
export function AdminProductFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: fetchAdminCategories,
  });
  const brandsQuery = useQuery({
    queryKey: ['admin', 'brands'],
    queryFn: fetchAdminBrands,
  });
  const productQuery = useQuery({
    queryKey: ['admin', 'products', 'detail', id ?? 'new'],
    queryFn: () => fetchAdminProductById(id ?? ''),
    enabled: isEditing,
  });

  if (isEditing && productQuery.isLoading) {
    return <LoadingState label="Loading product…" />;
  }

  if (isEditing && productQuery.isError) {
    return (
      <ErrorState
        title="Could Not Load Product"
        description={mapAdminCatalogError(productQuery.error)}
        onRetry={() => void productQuery.refetch()}
      />
    );
  }

  if (isEditing && !productQuery.data) {
    return (
      <ErrorState
        title="Product Not Found"
        description="That product may have been deleted."
        onRetry={() => navigate(ROUTES.adminProducts)}
      />
    );
  }

  const existing = isEditing ? (productQuery.data ?? null) : null;

  return (
    <ProductFormInner
      key={existing?.id ?? 'new'}
      existing={existing}
      categories={categoriesQuery.data ?? []}
      brands={brandsQuery.data ?? []}
      onSaved={async (savedId, createdNew) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
          queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        ]);
        if (createdNew) {
          navigate(adminProductEditPath(savedId), { replace: true });
        }
      }}
      onRefetchProduct={async () => {
        if (id) {
          await productQuery.refetch();
          await queryClient.invalidateQueries({ queryKey: ['catalog'] });
        }
      }}
    />
  );
}

interface ProductFormInnerProps {
  existing: LiveProduct | null;
  categories: Awaited<ReturnType<typeof fetchAdminCategories>>;
  brands: Awaited<ReturnType<typeof fetchAdminBrands>>;
  onSaved: (savedId: string, createdNew: boolean) => Promise<void>;
  onRefetchProduct: () => Promise<void>;
}

function ProductFormInner({
  existing,
  categories,
  brands,
  onSaved,
  onRefetchProduct,
}: ProductFormInnerProps) {
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [variantBusy, setVariantBusy] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: existing ? toFormValues(existing) : EMPTY_PRODUCT_VALUES,
  });

  const variantForm = useForm<VariantFormValues>({
    resolver: zodResolver(variantFormSchema),
    defaultValues: EMPTY_VARIANT_VALUES,
  });

  const isFeatured = useWatch({ control, name: 'isFeatured' }) ?? false;
  const isBestSeller = useWatch({ control, name: 'isBestSeller' }) ?? false;
  const isNewArrival = useWatch({ control, name: 'isNewArrival' }) ?? false;
  const nameVal = useWatch({ control, name: 'name' }) ?? '';

  const submitWithStatus = async (values: ProductFormValues, publishOverride?: boolean) => {
    setFeedback(null);
    try {
      if (existing) {
        await updateAdminProduct(existing.id, values, publishOverride);
        setFeedback({
          kind: 'ok',
          text:
            publishOverride === false
              ? 'Product saved as Draft (hidden from storefront).'
              : 'Product updated and saved!',
        });
        await onSaved(existing.id, false);
      } else {
        const newId = await createAdminProduct(values, publishOverride);
        setFeedback({
          kind: 'ok',
          text: 'Product created! You can now upload images and add variants below.',
        });
        await onSaved(newId, true);
      }
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    }
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!existing) return;
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setFeedback(null);
    setUploadingCount(files.length);
    let uploaded = 0;
    try {
      for (const file of files) {
        const validationError = validateProductImageFile(file);
        if (validationError) {
          throw new Error(validationError);
        }
        const shouldBePrimary = existing.rawImages.length === 0 && uploaded === 0;
        await uploadProductImage(
          existing.id,
          file,
          existing.name,
          shouldBePrimary,
          existing.rawImages.length + uploaded
        );
        uploaded += 1;
      }
      await onRefetchProduct();
      setFeedback({
        kind: 'ok',
        text: `Uploaded ${uploaded} product ${uploaded === 1 ? 'image' : 'images'}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    } finally {
      setUploadingCount(0);
    }
  };

  const handleSetPrimary = async (image: ProductImageRow) => {
    if (!existing) return;
    setFeedback(null);
    try {
      await setPrimaryProductImage(existing.id, image);
      await onRefetchProduct();
      setFeedback({ kind: 'ok', text: 'Primary thumbnail image updated.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    }
  };

  const handleDeleteImage = async (image: ProductImageRow) => {
    if (!existing) return;
    setFeedback(null);
    try {
      await deleteProductImage(existing.id, image, existing.rawImages);
      await onRefetchProduct();
      setFeedback({ kind: 'ok', text: 'Product image removed.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    }
  };

  const handleAddVariant = async (values: VariantFormValues) => {
    if (!existing) return;
    setVariantBusy(true);
    setFeedback(null);
    try {
      await createProductVariant(existing.id, values);
      variantForm.reset(EMPTY_VARIANT_VALUES);
      await onRefetchProduct();
      setFeedback({ kind: 'ok', text: `Variant “${values.variantName}” added.` });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    } finally {
      setVariantBusy(false);
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    setVariantBusy(true);
    setFeedback(null);
    try {
      await deleteProductVariant(variantId);
      await onRefetchProduct();
      setFeedback({ kind: 'ok', text: 'Variant deleted.' });
    } catch (err) {
      setFeedback({ kind: 'err', text: mapAdminCatalogError(err) });
    } finally {
      setVariantBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <Button asChild variant="outline" size="sm">
            <Link to={ROUTES.adminProducts}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Products</span>
            </Link>
          </Button>
          <h2 className="font-headline text-headline-md text-on-surface">
            {existing ? 'Edit Product' : 'Add New Product'}
          </h2>
        </div>
        {existing && (
          <Badge variant={existing.isActive ? 'status' : 'outline'}>
            {existing.isActive ? 'Active (Published)' : 'Draft (Hidden)'}
          </Badge>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={
            feedback.kind === 'ok'
              ? 'flex items-center gap-gutter-sm rounded-lg border border-success/30 bg-success-container px-gutter-md py-gutter-sm font-label text-label-md text-success'
              : 'flex items-center gap-gutter-sm rounded-lg border border-error/30 bg-error-container px-gutter-md py-gutter-sm font-label text-label-md text-on-error-container'
          }
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((vals) => submitWithStatus(vals, true))}
        className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12"
      >
        {/* Main Column */}
        <div className="flex flex-col gap-gutter-lg lg:col-span-8">
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-on-surface">Basic Information</h3>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-name">Product Name *</Label>
              <Input
                id="prod-name"
                placeholder="e.g. Rose-Gold Pearl Pendant Necklace"
                aria-invalid={Boolean(errors.name)}
                {...register('name')}
              />
              {errors.name && (
                <p className="font-label text-label-md text-error">{errors.name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <Label htmlFor="prod-slug">URL Slug *</Label>
                  <button
                    type="button"
                    onClick={() =>
                      setValue('slug', slugifyProductName(nameVal), { shouldValidate: true })
                    }
                    className="font-label text-label-sm text-primary hover:underline cursor-pointer"
                  >
                    Generate from name
                  </button>
                </div>
                <Input
                  id="prod-slug"
                  placeholder="rose-gold-pearl-pendant"
                  aria-invalid={Boolean(errors.slug)}
                  {...register('slug')}
                />
                {errors.slug && (
                  <p className="font-label text-label-md text-error">{errors.slug.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-sku">SKU *</Label>
                <Input
                  id="prod-sku"
                  placeholder="AA-WMN-101"
                  aria-invalid={Boolean(errors.sku)}
                  {...register('sku')}
                />
                {errors.sku && (
                  <p className="font-label text-label-md text-error">{errors.sku.message}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-short-desc">Short Description</Label>
              <Textarea
                id="prod-short-desc"
                rows={2}
                placeholder="Concise highlight shown on product cards and quick view."
                {...register('shortDescription')}
              />
              {errors.shortDescription && (
                <p className="font-label text-label-md text-error">
                  {errors.shortDescription.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-desc">Full Description</Label>
              <Textarea
                id="prod-desc"
                rows={5}
                placeholder="Describe materials, dimensions, care guidance, and occasion inspiration."
                {...register('description')}
              />
            </div>
          </section>

          {/* Pricing & Inventory */}
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Pricing &amp; Base Inventory
            </h3>

            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-price">Selling Price (BDT) *</Label>
                <Input id="prod-price" type="number" step="0.01" min="0" {...register('price')} />
                {errors.price && (
                  <p className="font-label text-label-md text-error">{errors.price.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-compare">Compare-at Price (BDT)</Label>
                <Input
                  id="prod-compare"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Optional"
                  {...register('compareAtPrice')}
                />
                {errors.compareAtPrice && (
                  <p className="font-label text-label-md text-error">
                    {errors.compareAtPrice.message}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-cost">Cost Price (Write-Only)</Label>
                <Input
                  id="prod-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Protected field"
                  {...register('costPrice')}
                />
                <p className="font-label text-label-sm text-on-surface-variant">
                  Protected by column-level REVOKE (hidden from storefront SELECT).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-stock">Base Stock Quantity *</Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  {...register('stockQuantity')}
                />
                {errors.stockQuantity && (
                  <p className="font-label text-label-md text-error">
                    {errors.stockQuantity.message}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <Label htmlFor="prod-low-stock">Low-Stock Threshold *</Label>
                <Input
                  id="prod-low-stock"
                  type="number"
                  min="0"
                  step="1"
                  {...register('lowStockThreshold')}
                />
                {errors.lowStockThreshold && (
                  <p className="font-label text-label-md text-error">
                    {errors.lowStockThreshold.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* SEO */}
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-on-surface">SEO Metadata</h3>
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-meta-title">SEO Title</Label>
              <Input id="prod-meta-title" {...register('metaTitle')} />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-meta-desc">SEO Description</Label>
              <Textarea id="prod-meta-desc" rows={2} {...register('metaDescription')} />
            </div>
          </section>
        </div>

        {/* Sidebar Column */}
        <div className="flex flex-col gap-gutter-lg lg:col-span-4">
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-on-surface">Organization</h3>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-category">Category *</Label>
              <select
                id="prod-category"
                className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
                {...register('categoryId')}
              >
                <option value="">Select category…</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.parent_id ? `— ${cat.name}` : cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="font-label text-label-md text-error">{errors.categoryId.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <Label htmlFor="prod-brand">Brand</Label>
              <select
                id="prod-brand"
                className="h-10 rounded-md border border-outline-variant bg-surface px-3 font-body text-body-md text-on-surface"
                {...register('brandId')}
              >
                <option value="">None</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <Checkbox
                  id="prod-featured"
                  checked={isFeatured}
                  onCheckedChange={(c) => setValue('isFeatured', Boolean(c))}
                />
                <Label htmlFor="prod-featured" className="cursor-pointer font-body">
                  Featured product
                </Label>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <Checkbox
                  id="prod-bestseller"
                  checked={isBestSeller}
                  onCheckedChange={(c) => setValue('isBestSeller', Boolean(c))}
                />
                <Label htmlFor="prod-bestseller" className="cursor-pointer font-body">
                  Best seller
                </Label>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <Checkbox
                  id="prod-new"
                  checked={isNewArrival}
                  onCheckedChange={(c) => setValue('isNewArrival', Boolean(c))}
                />
                <Label htmlFor="prod-new" className="cursor-pointer font-body">
                  New arrival
                </Label>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-md">
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>{existing ? 'Save & Publish' : 'Publish Product'}</span>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                className="w-full"
                onClick={() => void handleSubmit((vals) => submitWithStatus(vals, false))()}
              >
                Save as Draft
              </Button>
            </div>
          </section>
        </div>
      </form>

      {/* Media & Variants (Available Once Product Exists) */}
      {existing ? (
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          {/* Product Images (`product-images` bucket) */}
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface">Product Images</h3>
                <p className="font-label text-label-sm text-on-surface-variant">
                  JPG, PNG, WebP, or AVIF · Max 5 MB · Stored in `product-images` bucket.
                </p>
              </div>
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full border border-primary bg-primary px-gutter-md font-label text-label-md text-on-primary cursor-pointer hover:opacity-90">
                {uploadingCount > 0 ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>
                  {uploadingCount > 0 ? `Uploading (${uploadingCount})…` : 'Upload Images'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  disabled={uploadingCount > 0}
                  onChange={(e) => void handleImageUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>

            {existing.rawImages.length === 0 ? (
              <p className="rounded-lg border border-dashed border-outline-variant p-gutter-lg text-center font-body text-body-md text-on-surface-variant">
                No images uploaded yet. Upload your first photo to set the product thumbnail.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3">
                {existing.rawImages.map((img) => (
                  <div
                    key={img.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface"
                  >
                    <div className="relative aspect-square overflow-hidden bg-surface-container-low">
                      <img
                        src={img.image_url}
                        alt={img.alt_text ?? existing.name}
                        className="h-full w-full object-cover"
                      />
                      {img.is_primary && (
                        <Badge variant="status" className="absolute top-1.5 left-1.5">
                          Primary
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 p-1.5">
                      {!img.is_primary ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleSetPrimary(img)}
                          className="h-7 px-2 text-label-sm"
                        >
                          <Star className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Primary</span>
                        </Button>
                      ) : (
                        <span className="px-2 font-label text-label-sm text-success">
                          Thumbnail
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Delete image"
                        onClick={() => void handleDeleteImage(img)}
                        className="h-7 w-7 p-0 text-error hover:bg-error-container"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Variants Manager */}
          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:col-span-6">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Variants &amp; Stock ({existing.rawVariants.length})
            </h3>

            {existing.rawVariants.length > 0 && (
              <div className="divide-y divide-outline-variant rounded-lg border border-outline-variant">
                {existing.rawVariants.map((variant) => (
                  <div
                    key={variant.id}
                    className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface">
                        {variant.variant_name}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        SKU: {variant.sku}
                        {variant.color ? ` · ${variant.color}` : ''}
                        {variant.size ? ` · ${variant.size}` : ''}
                        {Number(variant.price_adjustment) !== 0
                          ? ` · ${Number(variant.price_adjustment) > 0 ? '+' : ''}${formatPrice(Number(variant.price_adjustment))}`
                          : ''}
                        {` · Stock: ${variant.stockQuantity}`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={variantBusy}
                      aria-label={`Delete variant ${variant.variant_name}`}
                      onClick={() => void handleDeleteVariant(variant.id)}
                      className="text-error hover:bg-error-container"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <form
              noValidate
              onSubmit={variantForm.handleSubmit(handleAddVariant)}
              className="grid grid-cols-1 gap-gutter-sm rounded-lg border border-outline-variant bg-surface p-gutter-md sm:grid-cols-2"
            >
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label htmlFor="var-name">Variant Name *</Label>
                <Input
                  id="var-name"
                  placeholder="e.g. Rose Gold · 18 inch"
                  {...variantForm.register('variantName')}
                />
                {variantForm.formState.errors.variantName && (
                  <p className="font-label text-label-sm text-error">
                    {variantForm.formState.errors.variantName.message}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-color">Color</Label>
                <Input id="var-color" placeholder="Rose Gold" {...variantForm.register('color')} />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-size">Size</Label>
                <Input id="var-size" placeholder="18 inch" {...variantForm.register('size')} />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-sku">Variant SKU *</Label>
                <Input id="var-sku" placeholder="AA-WMN-101-RG" {...variantForm.register('sku')} />
                {variantForm.formState.errors.sku && (
                  <p className="font-label text-label-sm text-error">
                    {variantForm.formState.errors.sku.message}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-adj">Price Adjustment (BDT)</Label>
                <Input
                  id="var-adj"
                  type="number"
                  step="0.01"
                  {...variantForm.register('priceAdjustment')}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-stock">Stock Qty *</Label>
                <Input
                  id="var-stock"
                  type="number"
                  min="0"
                  step="1"
                  {...variantForm.register('stockQuantity')}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="var-low">Low-Stock Threshold</Label>
                <Input
                  id="var-low"
                  type="number"
                  min="0"
                  step="1"
                  {...variantForm.register('lowStockThreshold')}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="outline" size="sm" disabled={variantBusy}>
                  <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Add Variant</span>
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-bright p-gutter-lg text-center font-body text-body-md text-on-surface-variant">
          Save this product first to unlock image uploads and variant management.
        </p>
      )}
    </div>
  );
}
