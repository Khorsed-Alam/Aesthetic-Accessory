import type { ReactNode } from 'react';
import { Gem } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { BRAND } from '@/lib/constants';
import { selectCartCount, selectWishlistCount, useCartStore, useWishlistStore } from '@/stores';

export interface AuthLayoutProps {
  children?: ReactNode;
  imageUrl?: string;
  imageAlt?: string;
}

export function AuthLayout({
  children,
  imageUrl = '/images/stitch/stitch-01.png',
  imageAlt = 'Aesthetic Accessory signature rose-gold necklaces and pearl earrings',
}: AuthLayoutProps) {
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useWishlistStore(selectWishlistCount);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <Header wishlistCount={wishlistCount} cartCount={cartCount} />
      <main className="flex flex-1 items-center py-section-sm">
        <div className="mx-auto w-full max-w-6xl px-gutter-md lg:px-gutter-xl">
          <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-outline-variant bg-surface-bright shadow-[var(--shadow-ambient)] lg:grid-cols-12">
            <div className="flex flex-col justify-between border-b border-outline-variant bg-surface-container-low lg:col-span-6 lg:border-r lg:border-b-0">
              <div className="relative aspect-[4/3] overflow-hidden lg:flex-1 lg:aspect-auto">
                {imageUrl ? (
                  <img src={imageUrl} alt={imageAlt} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-gutter-sm p-gutter-xl text-center">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-primary">
                      <Gem className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                    <span className="font-headline text-headline-sm text-on-surface">
                      {BRAND.name}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs border-t border-outline-variant bg-surface-container-low p-gutter-lg sm:p-gutter-xl">
                <span className="font-label text-label-md text-secondary">{BRAND.sloganBn}</span>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {BRAND.taglineEn} Thoughtfully curated accessories for women and little ones.
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-center bg-surface-bright p-gutter-lg sm:p-gutter-xl lg:col-span-6 lg:p-section-sm">
              {children ?? <Outlet />}
            </div>
          </div>
        </div>
      </main>
      <Footer showNewsletter={false} />
    </div>
  );
}
