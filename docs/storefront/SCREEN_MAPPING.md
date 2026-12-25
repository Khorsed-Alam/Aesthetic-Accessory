# Stitch Screen Mapping — Storefront (Phase 03)

Complete mapping of all **49 Google Stitch screen exports** to React pages, routes, reusable components, assets, and implementation status.

## 1. Customer-Facing Storefront Screens Implemented in Phase 03 (26 Screens)

| # | Stitch Screen Folder | React Page | Route | Key Reusable Components | Primary Assets | Status |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `homepage` | `HomePage` | `/` | `SectionWrapper`, `SectionHeading`, `CategoryGrid`, `CategoryCard`, `ProductCard`, `RatingStars`, `Badge`, `Button` | `stitch-01..12.png`, `brand-slogan-bn.png` | IMPLEMENTED |
| 2 | `women_s_collection` | `CollectionPage` (`presetSlug="women"`) | `/women`, `/collections/women` | `Breadcrumb`, `FilterSidebar`, `SortDropdown`, `ProductCard`, `Drawer`, `Pagination`, `Badge` | `stitch-09.png` + product images | IMPLEMENTED |
| 3 | `kids_collection` | `CollectionPage` (`presetSlug="kids"`) | `/kids`, `/collections/kids` | `Breadcrumb`, `FilterSidebar`, `SortDropdown`, `ProductCard`, `Drawer`, `Pagination`, `Badge` | `stitch-10.png` + product images | IMPLEMENTED |
| 4 | `category_listing` | `CollectionPage` | `/category/:slug`, `/collections/:slug` | `Breadcrumb`, `FilterSidebar`, `SortDropdown`, `ProductCard`, `Drawer`, `Pagination`, `EmptyState` | Category images (`stitch-02..11.png`) | IMPLEMENTED |
| 5 | `new_arrivals` | `CollectionPage` (`presetSlug="new-arrivals"`) | `/new-arrivals` | Same dynamic `CollectionPage` | `stitch-01.png` + product images | IMPLEMENTED |
| 6 | `best_sellers` | `CollectionPage` (`presetSlug="best-sellers"`) | `/best-sellers` | Same dynamic `CollectionPage` | `stitch-12.png` + product images | IMPLEMENTED |
| 7 | `special_offers_discounts` | `CollectionPage` (`presetSlug="offers"`) | `/offers` | Same `CollectionPage` + sample coupon cards | `stitch-11.png` + product images | IMPLEMENTED |
| 8 | `product_listing` | `ProductListingPage` | `/products` | `PageHeader`, `FilterSidebar`, `PriceRange`, `SearchBar`, `SortDropdown`, `ProductCard`, `Checkbox`, `Drawer`, `Pagination` | `stitch-01..12.png` | IMPLEMENTED |
| 9 | `product_details` | `ProductDetailsPage` | `/products/:slug`, `/product/:slug` | `Breadcrumb`, `ProductPrice`, `ProductBadge`, `QuantitySelector`, `AddToCartButton`, `WishlistButton`, `Tabs`, `Dialog`, `ProductCard` | Product gallery (`stitch-01..12.png`) | IMPLEMENTED |
| 10 | `elegant_pearl_necklace_product_details` | `ProductDetailsPage` | `/products/elegant-pearl-necklace` | Same dynamic `ProductDetailsPage` | `stitch-01,02,09,11.png` | IMPLEMENTED |
| 11 | `product_out_of_stock` | `ProductDetailsPage` | `/products/blush-pearl-hair-claw` | Out-of-stock branch with `Input` + notify-me UI preview | `stitch-06,12.png` | IMPLEMENTED |
| 12 | `shopping_bag` | `CartPage` | `/cart` | `PageHeader`, `QuantitySelector`, `Button`, `Dialog` (Phase 08 checkout placeholder) | Cart item snapshot URLs | IMPLEMENTED |
| 13 | `empty_shopping_cart` | `CartPage` (empty branch) | `/cart` | `EmptyState`, `Button` | — | IMPLEMENTED |
| 14 | `wishlist` | `WishlistPage` | `/wishlist` | `PageHeader`, `ProductImage`, `ProductBadge`, `ProductPrice`, `Button` | Product images | IMPLEMENTED |
| 15 | `empty_wishlist` | `WishlistPage` (empty branch) | `/wishlist` | `EmptyState`, `Button` | — | IMPLEMENTED |
| 16 | `search_results` | `SearchPage` | `/search?q=...` | `PageHeader`, `SearchBar`, `SortDropdown`, `ProductCard` | `stitch-01..12.png` | IMPLEMENTED |
| 17 | `no_search_results` | `SearchPage` (empty branch) | `/search?q=...` | `EmptyState`, `Button` | — | IMPLEMENTED |
| 18 | `about_us` | `AboutPage` | `/about` | `SectionWrapper`, `SectionHeading`, `Breadcrumb`, `Badge` | `stitch-01,09,10.png` | IMPLEMENTED |
| 19 | `contact_us` | `ContactPage` | `/contact` | `PageHeader`, `Input`, `Textarea`, `Label`, `Button` + RHF/Zod | — | IMPLEMENTED |
| 20 | `successful_form_submission` | `ContactPage` (submitted state) | `/contact` | Inline preview confirmation state | — | IMPLEMENTED (client-only preview) |
| 21 | `frequently_asked_questions` | `FaqPage` | `/faq` | `PageHeader`, `SearchBar`, `Accordion`, `EmptyState` | — | IMPLEMENTED |
| 22 | `shipping_delivery_policy` | `PolicyPage` (`shipping-policy`) | `/shipping-policy` | `PageHeader`, `Badge`, `Button` | — | IMPLEMENTED |
| 23 | `return_exchange_policy` | `PolicyPage` (`return-policy`) | `/return-policy` | Same reusable `PolicyPage` | — | IMPLEMENTED |
| 24 | `privacy_policy` | `PolicyPage` (`privacy-policy`) | `/privacy-policy` | Same reusable `PolicyPage` | — | IMPLEMENTED |
| 25 | `terms_conditions` | `PolicyPage` (`terms`) | `/terms` | Same reusable `PolicyPage` | — | IMPLEMENTED |
| 26 | `404_page_not_found` | `NotFoundPage` | `*` | `EmptyState`, `Button` | — | IMPLEMENTED |

## 2. Shared States & Partial Coverage (3 Screens)

| # | Stitch Screen Folder | Coverage | Status |
| ---: | --- | --- | --- |
| 27 | `general_loading_state` | `LoadingFallback` wraps all `React.lazy()` routes in `src/routes/index.tsx` | IMPLEMENTED (Phase 01/02) |
| 28 | `network_error` | `RouteErrorPage` + `ErrorState` handle router errors | IMPLEMENTED (Phase 01/02) |
| 29 | `quick_view_modal` | `Dialog` primitive exists; full product click navigates directly to `ProductDetailsPage` | DEFERRED (optional enhancement) |

## 3. Deferred to Future Phases (20 Screens — Outside Phase 03 Scope)

| # | Stitch Screen Folder | Target Phase |
| ---: | --- | --- |
| 30 | `customer_login` | Phase 05 — Authentication (`AuthLayout` preview live at `/auth-preview`) |
| 31 | `customer_registration` | Phase 05 — Authentication |
| 32 | `forgot_password` | Phase 05 — Authentication |
| 33 | `my_account_dashboard` | Phase 05 — Authentication / Account |
| 34 | `edit_profile` | Phase 05 — Authentication / Account |
| 35 | `address_book` | Phase 05 — Authentication / Account |
| 36 | `customer_reviews` | Phase 06 — Product Management & Verified Reviews |
| 37 | `checkout_step_1_information` | Phase 08 — Checkout & Orders |
| 38 | `checkout_step_2_delivery_payment` | Phase 08 / 09 — Checkout & Payments |
| 39 | `order_confirmation` | Phase 08 — Checkout & Orders |
| 40 | `my_orders` | Phase 08 — Checkout & Orders |
| 41 | `no_orders_yet` | Phase 08 — Checkout & Orders |
| 42 | `order_details` | Phase 08 — Checkout & Orders |
| 43 | `order_tracking` | Phase 08 — Checkout & Orders |
| 44 | `payment_failed` | Phase 09 — Payment Integration |
| 45 | `admin_dashboard` | Phase 10 — Admin Dashboard (`AdminLayout` preview live at `/admin-preview`) |
| 46 | `admin_product_management` | Phase 10 — Admin Dashboard |
| 47 | `admin_order_management` | Phase 10 — Admin Dashboard |
| 48 | `admin_customer_management` | Phase 10 — Admin Dashboard |
| 49 | `admin_store_settings_content_management` | Phase 10 — Admin Dashboard |

**Total accounted for:** `26 + 3 + 20 = 49/49` Stitch screen exports.
