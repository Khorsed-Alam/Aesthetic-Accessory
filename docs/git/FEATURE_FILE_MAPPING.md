# Feature-to-File Mapping — Aesthetic Accessory

This document maps all 260 project files (plus the 6 repository Git docs on `docs/project-documentation`) to the exact feature, bug-fix, and documentation branches that introduce or update them. The 205 Google Stitch HTML/PNG reference exports remain untouched in the initial commit (`2307e90`) on `main`.

---

## Integrated into `develop` (Phases 01–08)

### `feature/project-foundation`
- **Build & Tooling:** `.env.example`, `.gitattributes`, `.gitignore`, `.prettierignore`, `.prettierrc`, `components.json`, `eslint.config.js`, `index.html`, `package.json`, `package-lock.json`, `tsconfig.app.json`, `tsconfig.json`, `tsconfig.node.json`, `vercel.json`, `vite.config.ts`
- **Core App & Design Primitives:** `src/vite-env.d.ts`, `src/main.tsx`, `src/App.tsx` (baseline), `src/styles/globals.css` (base Stitch tokens), `src/lib/{env,supabase,utils,constants}.ts`, `src/contexts/AppProviders.tsx`, `src/types/database.types.ts` (Phase 08 schema), `src/components/common/{EmptyState,ErrorBoundary,ErrorState,LoadingFallback,LoadingState,RouteErrorPage}.tsx`, `src/components/ui/*` (20 Radix/shadcn primitives), folder `.gitkeep` markers
- **Core Database Migrations & Seed:** `supabase/migrations/20261225000001_extensions_enums_helpers.sql` through `20261225000008_harden_admin_rpcs.sql`, `supabase/seed.sql`

### `feature/storefront-ui`
- **Shared Layouts & Marquee:** `src/components/layout/{Container,Footer,Header,MainLayout,PageHeader,SectionHeading,SectionWrapper}.tsx`, `src/styles/globals.css` (announcement marquee), `public/images/stitch/*` (13 assets)
- **Storefront Data & Category UI:** `src/data/{categories,collections,faqs,index,navigation,policies,products,testimonials}.ts`, `src/types/{category,collection,index}.ts`, `src/components/product/{CategoryCard,CategoryGrid,RatingStars}.tsx`
- **Pages & Base Router:** `src/pages/home/HomePage.tsx`, `src/pages/collections/CollectionPage.tsx`, `src/pages/static/{AboutPage,ContactPage,DesignSystemPage,FaqPage,NotFoundPage,PolicyPage}.tsx`, `src/routes/index.tsx` (Phase 08 routes)

### `feature/authentication`
- **Migration:** `supabase/migrations/20261225000009_addresses_division.sql`
- **Auth State, Guards & Services:** `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/schemas/auth.schema.ts`, `src/services/{auth,account}.service.ts`, `src/components/auth/{AdminRoute,AuthLoading,GuestRoute,PasswordInput,PasswordStrength,ProtectedRoute}.tsx`
- **Layouts & Pages:** `src/components/layout/{AccountLayout,AuthLayout}.tsx`, `src/pages/auth/{AuthCallbackPage,ForgotPasswordPage,LoginPage,RegisterPage,ResetPasswordPage,VerifyEmailPage}.tsx`, `src/pages/account/{AccountDashboardPage,AddressesPage,ProfilePage,SettingsPage}.tsx`

### `feature/product-catalog`
- **Data & Hooks:** `src/types/product.ts`, `src/lib/product-utils.ts`, `src/services/{catalog.service,catalog.mapper}.ts`, `src/hooks/useCatalog.ts`
- **Product Components:** `src/components/product/{FilterSidebar,PriceRange,ProductBadge,ProductCard,ProductImage,ProductPrice,QuantitySelector,QuickViewDialog,SearchBar,SortDropdown}.tsx`
- **Pages:** `src/pages/product/{ProductListingPage,ProductDetailsPage}.tsx`, `src/pages/search/SearchPage.tsx`

### `feature/admin-products`
- **Schema & Service:** `src/schemas/product.schema.ts`, `src/services/admin-product.service.ts`
- **Admin UI:** `src/components/layout/AdminLayout.tsx` (Phase 08 nav), `src/pages/admin/{AdminProductsPage,AdminProductFormPage}.tsx`

### `feature/cart-wishlist`
- **Migration:** `supabase/migrations/20261225000010_cart_stock_validation_and_privacy.sql`
- **Stores, Services & Sync:** `src/types/{cart,wishlist}.ts`, `src/services/{cart,wishlist}.service.ts`, `src/stores/{cart.store,wishlist.store,index}.ts`, `src/hooks/useCartWishlistSync.ts`
- **UI & Pages:** `src/components/product/{AddToCartButton,WishlistButton}.tsx`, `src/pages/cart/CartPage.tsx`, `src/pages/wishlist/WishlistPage.tsx`

### `feature/checkout`
- **Migration:** `supabase/migrations/20261225000011_checkout_orders_and_coupons.sql`
- **Domain & Validation:** `src/data/bangladesh.ts`, `src/schemas/checkout.schema.ts`, `src/services/checkout.service.ts`
- **Pages:** `src/pages/checkout/{CheckoutPage,OrderConfirmationPage}.tsx` (COD baseline)

### `feature/order-management`
- **Customer Order Pages:** `src/pages/account/{OrdersPage,OrderDetailPage}.tsx` (Phase 08 baseline)
- **Admin Order Pages:** `src/pages/admin/{AdminOrdersPage,AdminOrderDetailPage}.tsx`

---

## Open Unmerged Review Branches (Branched Off `develop`)

### `feature/payment-gateways`
- **Migration & Types:** `supabase/migrations/20261225000012_payment_gateway_integration.sql`, `src/types/database.types.ts` (regenerated)
- **Edge Functions:** `supabase/functions/_shared/{cors,redaction,supabase}.ts`, `supabase/functions/_shared/gateways/{aamarpay,bkash,nagad,sslcommerz,types}.ts`, `supabase/functions/{create-payment,verify-payment,payment-webhook,reconcile-payments}/index.ts`
- **Frontend Services:** `src/services/payments/{aamarpay,bkash,nagad,payment,payment-verification,sslcommerz}.service.ts`
- **Routes & UI Updates:** `src/lib/constants.ts`, `src/routes/index.tsx`, `src/components/layout/AdminLayout.tsx`, `src/pages/checkout/CheckoutPage.tsx`, `src/pages/account/OrderDetailPage.tsx`, `src/pages/payment/PaymentStatusPage.tsx`, `src/pages/admin/{AdminPaymentsPage,AdminPaymentDetailPage}.tsx`

### `fix/payment-security` *(branched off `feature/payment-gateways`)*
- **Migration:** `supabase/migrations/20261225000013_grant_payments_new_columns.sql`
- **UI Fix:** `src/pages/checkout/CheckoutPage.tsx` (scroll unconfigured sandbox banner into view + Step 2 subtitle fix)

### `feature/animated-splash-screen`
- **Styles:** `src/styles/globals.css` (6-scene editorial keyframes & reduced-motion rules)
- **Component & Integration:** `src/components/common/SplashScreen.tsx`, `src/lib/constants.ts` (`splashTagline`, `splashLoading`), `src/App.tsx`

### `docs/database-architecture`
- `PHASE_04_REPORT.md`, `docs/database/{DATABASE_ARCHITECTURE,ER_DIAGRAM,MIGRATION_GUIDE,RLS_SECURITY_AUDIT,SCHEMA_REFERENCE,STORAGE_CONFIGURATION}.md`

### `docs/payment-documentation`
- `PHASE_09_PAYMENT_GATEWAY_REPORT.md`, `docs/payments/{GATEWAY_SETUP,PAYMENT_ARCHITECTURE,PAYMENT_LIFECYCLE,TEST_RESULTS,WEBHOOK_SECURITY}.md`

### `docs/project-documentation`
- `README.md`, `PROJECT_PROGRESS.md`, `PHASE_01_REPORT.md`, `PHASE_02_REPORT.md`, `PHASE_03_REPORT.md`, `PHASE_05_REPORT.md`, `PHASE_06_PRODUCT_CATALOG_REPORT.md`, `PHASE_07_CART_WISHLIST_REPORT.md`, `PHASE_08_CHECKOUT_ORDER_REPORT.md`, `SPLASH_SCREEN_REPORT.md`, `GIT_REPOSITORY_REPORT.md`
- `docs/ARCHITECTURE.md`, `docs/{design,storefront,authentication,cart,checkout,git}/*.md`
