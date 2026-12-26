import type { ReactNode } from 'react';
import { Outlet, ScrollRestoration } from 'react-router-dom';
import { ShoppingAssistant } from '@/components/assistant/ShoppingAssistant';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { selectCartCount, selectWishlistCount, useCartStore, useWishlistStore } from '@/stores';

export interface MainLayoutProps {
  children?: ReactNode;
  showNewsletter?: boolean;
  wishlistCount?: number;
  cartCount?: number;
}

export function MainLayout({
  children,
  showNewsletter = true,
  wishlistCount,
  cartCount,
}: MainLayoutProps) {
  const storeCartCount = useCartStore(selectCartCount);
  const storeWishlistCount = useWishlistStore(selectWishlistCount);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <ScrollRestoration />
      <Header
        wishlistCount={wishlistCount ?? storeWishlistCount}
        cartCount={cartCount ?? storeCartCount}
      />
      <main className="flex-1">{children ?? <Outlet />}</main>
      <Footer showNewsletter={showNewsletter} />
      <ShoppingAssistant />
    </div>
  );
}
