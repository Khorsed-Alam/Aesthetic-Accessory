/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { GuestRoute } from '@/components/auth/GuestRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { LoadingFallback } from '@/components/common/LoadingFallback';
import { RouteErrorPage } from '@/components/common/RouteErrorPage';
import { AccountLayout } from '@/components/layout/AccountLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const HomePage = lazy(() => import('@/pages/home/HomePage').then((m) => ({ default: m.HomePage })));
const CollectionPage = lazy(() =>
  import('@/pages/collections/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ProductListingPage = lazy(() =>
  import('@/pages/product/ProductListingPage').then((m) => ({ default: m.ProductListingPage }))
);
const ProductDetailsPage = lazy(() =>
  import('@/pages/product/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage }))
);
const SearchPage = lazy(() =>
  import('@/pages/search/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const CartPage = lazy(() => import('@/pages/cart/CartPage').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() =>
  import('@/pages/wishlist/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const AboutPage = lazy(() =>
  import('@/pages/static/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/static/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FaqPage = lazy(() => import('@/pages/static/FaqPage').then((m) => ({ default: m.FaqPage })));
const PolicyPage = lazy(() =>
  import('@/pages/static/PolicyPage').then((m) => ({ default: m.PolicyPage }))
);
const DesignSystemPage = lazy(() =>
  import('@/pages/static/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/static/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

// Phase 05 — Auth & Customer Account Pages
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const VerifyOtpPage = lazy(() =>
  import('@/pages/auth/VerifyOtpPage').then((m) => ({ default: m.VerifyOtpPage }))
);
const AuthCallbackPage = lazy(() =>
  import('@/pages/auth/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
);
const AccountDashboardPage = lazy(() =>
  import('@/pages/account/AccountDashboardPage').then((m) => ({
    default: m.AccountDashboardPage,
  }))
);
const ProfilePage = lazy(() =>
  import('@/pages/account/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AddressesPage = lazy(() =>
  import('@/pages/account/AddressesPage').then((m) => ({ default: m.AddressesPage }))
);
const OrdersPage = lazy(() =>
  import('@/pages/account/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/account/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const SecurityPage = lazy(() =>
  import('@/pages/account/SecurityPage').then((m) => ({ default: m.SecurityPage }))
);
const ChangePasswordPage = lazy(() =>
  import('@/pages/account/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage }))
);
const SessionsPage = lazy(() =>
  import('@/pages/account/SessionsPage').then((m) => ({ default: m.SessionsPage }))
);
const NotificationsPage = lazy(() =>
  import('@/pages/account/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const DeleteAccountPage = lazy(() =>
  import('@/pages/account/DeleteAccountPage').then((m) => ({ default: m.DeleteAccountPage }))
);

// Phase 06 — Admin Product Management Pages
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductFormPage = lazy(() =>
  import('@/pages/admin/AdminProductFormPage').then((m) => ({ default: m.AdminProductFormPage }))
);

// Phase 08 — Checkout, Confirmation & Order Management Pages
const CheckoutPage = lazy(() =>
  import('@/pages/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('@/pages/checkout/OrderConfirmationPage').then((m) => ({
    default: m.OrderConfirmationPage,
  }))
);
const OrderDetailPage = lazy(() =>
  import('@/pages/account/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('@/pages/admin/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage }))
);

// Phase 09 — Payment Status & Admin Payment Management Pages
const PaymentStatusPage = lazy(() =>
  import('@/pages/payment/PaymentStatusPage').then((m) => ({ default: m.PaymentStatusPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminPaymentDetailPage = lazy(() =>
  import('@/pages/admin/AdminPaymentDetailPage').then((m) => ({
    default: m.AdminPaymentDetailPage,
  }))
);

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<LoadingFallback />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: withSuspense(<HomePage />) },
      { path: '/women', element: withSuspense(<CollectionPage presetSlug="women" />) },
      { path: '/kids', element: withSuspense(<CollectionPage presetSlug="kids" />) },
      {
        path: '/new-arrivals',
        element: withSuspense(<CollectionPage presetSlug="new-arrivals" />),
      },
      {
        path: '/best-sellers',
        element: withSuspense(<CollectionPage presetSlug="best-sellers" />),
      },
      { path: '/offers', element: withSuspense(<CollectionPage presetSlug="offers" />) },
      { path: '/collections/:slug', element: withSuspense(<CollectionPage />) },
      { path: '/category/:slug', element: withSuspense(<CollectionPage />) },
      { path: '/products', element: withSuspense(<ProductListingPage />) },
      { path: '/products/:slug', element: withSuspense(<ProductDetailsPage />) },
      { path: '/product/:slug', element: withSuspense(<ProductDetailsPage />) },
      { path: '/search', element: withSuspense(<SearchPage />) },
      { path: '/cart', element: withSuspense(<CartPage />) },
      { path: '/wishlist', element: withSuspense(<WishlistPage />) },
      { path: '/about', element: withSuspense(<AboutPage />) },
      { path: '/contact', element: withSuspense(<ContactPage />) },
      { path: '/faq', element: withSuspense(<FaqPage />) },
      {
        path: '/shipping-policy',
        element: withSuspense(<PolicyPage policyKey="shipping-policy" />),
      },
      {
        path: '/return-policy',
        element: withSuspense(<PolicyPage policyKey="return-policy" />),
      },
      {
        path: '/privacy-policy',
        element: withSuspense(<PolicyPage policyKey="privacy-policy" />),
      },
      { path: '/terms', element: withSuspense(<PolicyPage policyKey="terms" />) },
      { path: '/design-system', element: withSuspense(<DesignSystemPage />) },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/checkout', element: withSuspense(<CheckoutPage />) },
          {
            path: '/order-confirmation/:id',
            element: withSuspense(<OrderConfirmationPage />),
          },
          {
            path: '/payment/success',
            element: withSuspense(<PaymentStatusPage variant="success" />),
          },
          {
            path: '/payment/failed',
            element: withSuspense(<PaymentStatusPage variant="failed" />),
          },
          {
            path: '/payment/cancelled',
            element: withSuspense(<PaymentStatusPage variant="cancelled" />),
          },
          {
            path: '/payment/pending',
            element: withSuspense(<PaymentStatusPage variant="pending" />),
          },
          {
            element: <AccountLayout />,
            children: [
              { path: '/account', element: withSuspense(<AccountDashboardPage />) },
              { path: '/account/profile', element: withSuspense(<ProfilePage />) },
              { path: '/account/addresses', element: withSuspense(<AddressesPage />) },
              { path: '/account/orders', element: withSuspense(<OrdersPage />) },
              { path: '/account/orders/:id', element: withSuspense(<OrderDetailPage />) },
              { path: '/account/settings', element: withSuspense(<SettingsPage />) },
              { path: '/account/security', element: withSuspense(<SecurityPage />) },
              { path: '/account/change-password', element: withSuspense(<ChangePasswordPage />) },
              { path: '/account/sessions', element: withSuspense(<SessionsPage />) },
              { path: '/account/notifications', element: withSuspense(<NotificationsPage />) },
              { path: '/account/delete', element: withSuspense(<DeleteAccountPage />) },
            ],
          },
        ],
      },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', element: withSuspense(<LoginPage />) },
          { path: '/register', element: withSuspense(<RegisterPage />) },
          { path: '/forgot-password', element: withSuspense(<ForgotPasswordPage />) },
        ],
      },
      { path: '/reset-password', element: withSuspense(<ResetPasswordPage />) },
      { path: '/verify-email', element: withSuspense(<VerifyEmailPage />) },
      { path: '/verify-otp', element: withSuspense(<VerifyOtpPage />) },
      { path: '/auth/callback', element: withSuspense(<AuthCallbackPage />) },
    ],
  },
  {
    path: '/auth-preview',
    element: (
      <AuthLayout>
        <div className="space-y-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">Auth Layout Preview</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Phase 02 shell matching the Stitch split-card login reference. Real auth is now live at
            /login and /register.
          </p>
          <div className="space-y-gutter-sm">
            <Label htmlFor="preview-email">Email</Label>
            <Input id="preview-email" placeholder="you@example.com" disabled />
          </div>
          <Button className="w-full" disabled>
            Login (Use /login)
          </Button>
        </div>
      </AuthLayout>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    element: <AdminRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AdminLayout />,
        children: [{ path: '/admin', element: withSuspense(<AdminDashboardPage />) }],
      },
      {
        element: <AdminLayout title="Product Management" />,
        children: [
          { path: '/admin/products', element: withSuspense(<AdminProductsPage />) },
          { path: '/admin/products/new', element: withSuspense(<AdminProductFormPage />) },
          { path: '/admin/products/:id/edit', element: withSuspense(<AdminProductFormPage />) },
        ],
      },
      {
        element: <AdminLayout title="Order Management" />,
        children: [
          { path: '/admin/orders', element: withSuspense(<AdminOrdersPage />) },
          { path: '/admin/orders/:id', element: withSuspense(<AdminOrderDetailPage />) },
        ],
      },
      {
        element: <AdminLayout title="Payment Management" />,
        children: [
          { path: '/admin/payments', element: withSuspense(<AdminPaymentsPage />) },
          { path: '/admin/payments/:id', element: withSuspense(<AdminPaymentDetailPage />) },
        ],
      },
    ],
  },
  {
    path: '/admin-preview',
    element: (
      <AdminLayout title="Dashboard Overview">
        <div className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg">
          <p className="font-body text-body-md text-on-surface-variant">
            Placeholder AdminLayout shell matching the Stitch sidebar layout. Admin modules and
            server-side authorization belong in Phase 10.
          </p>
        </div>
      </AdminLayout>
    ),
    errorElement: <RouteErrorPage />,
  },
]);
