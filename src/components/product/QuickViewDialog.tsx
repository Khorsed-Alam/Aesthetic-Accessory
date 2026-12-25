import { ArrowRight, CheckCircle2, PackageX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AddToCartButton } from '@/components/product/AddToCartButton';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductPrice } from '@/components/product/ProductPrice';
import { WishlistButton } from '@/components/product/WishlistButton';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { productPath } from '@/lib/constants';
import type { LiveProduct } from '@/services/catalog.mapper';
import { useCartStore, useWishlistStore } from '@/stores';

export interface QuickViewDialogProps {
  product: LiveProduct | null;
  onClose: () => void;
}

export function QuickViewDialog({ product, onClose }: QuickViewDialogProps) {
  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const isWishlisted = product
    ? wishlistItems.some((item) => item.productId === product.id)
    : false;
  const inStock = product ? product.availability !== 'out_of_stock' : false;

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl p-gutter-lg">
        {product && (
          <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2">
            <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
              <ProductImage
                src={product.images[0]?.url}
                alt={product.images[0]?.alt ?? product.name}
                aspect="square"
                zoomOnHover={false}
              />
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <DialogHeader className="text-left">
                <span className="font-label text-label-sm uppercase tracking-widest text-secondary">
                  {product.categoryLabel} · SKU {product.sku}
                </span>
                <DialogTitle className="font-headline text-headline-sm text-on-surface">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="font-body text-body-md text-on-surface-variant">
                  {product.shortDescription || 'Handpicked accessory from Aesthetic Accessory.'}
                </DialogDescription>
              </DialogHeader>

              <ProductPrice
                price={product.price}
                compareAtPrice={product.compareAtPrice}
                size="lg"
              />

              <div className="flex items-center gap-gutter-xs">
                {inStock ? (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 text-success"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md text-success">
                      {product.availability === 'low_stock'
                        ? `Low stock (${product.availableQuantity} left)`
                        : `In stock (${product.availableQuantity} available)`}
                    </span>
                  </>
                ) : (
                  <>
                    <PackageX
                      className="h-4 w-4 text-error"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md text-error">Out of stock</span>
                  </>
                )}
              </div>

              <div className="mt-auto flex flex-col gap-gutter-xs pt-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <div className="flex-1">
                    <AddToCartButton
                      inStock={inStock}
                      onAdd={() => {
                        addItem(product);
                        onClose();
                      }}
                    />
                  </div>
                  <WishlistButton
                    isWishlisted={isWishlisted}
                    onToggle={() => toggleWishlist(product.id)}
                  />
                </div>
                <Button asChild variant="outline" size="sm" onClick={onClose}>
                  <Link to={productPath(product.slug)}>
                    <span>View Full Details</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
