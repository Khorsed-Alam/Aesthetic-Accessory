# Component Inventory — Phase 02 Reusable UI Library

Every reusable component maps directly to Stitch HTML patterns found in the 49 screen exports.

---

## 1. Basic UI (`src/components/ui/`)

| Component | File | Primitive / Pattern | Variants & Notes |
| --- | --- | --- | --- |
| `Button` | `button.tsx` | Radix `Slot` + CVA | `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`; `sm`, `default`, `lg`, `icon`; pill radius |
| `IconButton` | `icon-button.tsx` | Built on `Button` | Circular icon button (`w-9 h-9 sm:w-10 sm:h-10`), required `aria-label`, optional subtle badge dot |
| `Input` | `input.tsx` | Native + token classes | Default rounded-lg and pill variants, focus ring, invalid state |
| `Textarea` | `textarea.tsx` | Native + token classes | Accessible multi-line form input |
| `Label` | `label.tsx` | `@radix-ui/react-label` | Matches Stitch `label-md` |
| `Select` | `select.tsx` | `@radix-ui/react-select` | Styled trigger, popover menu, keyboard nav |
| `Checkbox` | `checkbox.tsx` | `@radix-ui/react-checkbox` | Primary rose check indicator |
| `RadioGroup` / `RadioGroupItem` | `radio-group.tsx` | `@radix-ui/react-radio-group` | Accessible radio choices |
| `Badge` | `badge.tsx` | CVA | `default`, `primary`, `sale`, `status`, `success`, `warning`, `error`, `outline`, `numeric` |
| `Dialog` / `Modal` | `dialog.tsx` | `@radix-ui/react-dialog` | Accessible centered modal dialog (`Modal` exported as alias) |
| `Drawer` | `drawer.tsx` | `@radix-ui/react-dialog` | Slide-over sheet (`left`, `right`, `bottom`) for mobile nav, filters, cart |
| `Tooltip` | `tooltip.tsx` | `@radix-ui/react-tooltip` | Accessible hover/focus tooltips |
| `DropdownMenu` | `dropdown-menu.tsx` | `@radix-ui/react-dropdown-menu` | Exported as `DropdownMenu` & `Dropdown` alias |
| `Tabs` | `tabs.tsx` | `@radix-ui/react-tabs` | Product details & account tabs |
| `Accordion` | `accordion.tsx` | `@radix-ui/react-accordion` | FAQ & filter/details accordions |
| `Skeleton` | `skeleton.tsx` | Utility pulse block | Matches `surface-variant` (`#EFDEE5`) |
| `Spinner` | `spinner.tsx` | Lucide `Loader2` | `sm`, `md`, `lg` sizes with `role="status"` |
| `Breadcrumb` | `breadcrumb.tsx` | Semantic `<nav>` | Chevron-separated accessible trail |
| `Pagination` | `pagination.tsx` | Semantic `<nav>` | Previous / page numbers / Next with active pill state |

## 2. E-commerce Components (`src/components/product/`)

| Component | File | Purpose |
| --- | --- | --- |
| `ProductImage` | `ProductImage.tsx` | Square/custom-ratio framed product image with fallback icon & hover zoom |
| `ProductPrice` | `ProductPrice.tsx` | `font-mono tabular-nums` BDT (`৳`) price with optional strikethrough compare-at price |
| `ProductBadge` | `ProductBadge.tsx` | Sale / New Arrival / Best Seller / Out of Stock / Kids Safe badges |
| `RatingStars` | `RatingStars.tsx` | Rose-gold 1–5 star display with half/filled support and accessible label |
| `WishlistButton` | `WishlistButton.tsx` | Circular floating heart toggle button matching Stitch cards |
| `AddToCartButton` | `AddToCartButton.tsx` | Full-width or compact pill button with transient "Added" feedback |
| `ProductCard` | `ProductCard.tsx` | Canonical Stitch `card-action` composing image, badge, wishlist, title, rating, price, add-to-cart |
| `CategoryCard` | `CategoryCard.tsx` | Canonical Stitch `card-interactive` square tile with title + "Explore" link |
| `CategoryGrid` | `CategoryGrid.tsx` | Responsive 2 → 3 → 4 column grid wrapper |
| `QuantitySelector` | `QuantitySelector.tsx` | Accessible `- / qty / +` pill control with min/max bounds |
| `PriceRange` | `PriceRange.tsx` | `@radix-ui/react-slider` dual-thumb BDT range control |
| `FilterSidebar` | `FilterSidebar.tsx` | Reusable category/price/color filter card matching `product_listing` |
| `SortDropdown` | `SortDropdown.tsx` | Pill `Select` sort control (`Featured`, `Newest`, `Price: Low to High`, etc.) |
| `SearchBar` | `SearchBar.tsx` | Pill search bar matching Stitch `searchbar-standard` |

## 3. Layout & Feedback Components (`src/components/layout/` & `src/components/common/`)

| Component | File | Purpose |
| --- | --- | --- |
| `Container` | `layout/Container.tsx` | Centered `max-w-7xl` container with responsive gutters |
| `SectionWrapper` | `layout/SectionWrapper.tsx` | Surface-banded section (`default`, `bright`, `tinted`, `blush`) with Stitch rhythm |
| `SectionHeading` | `layout/SectionHeading.tsx` | Optional eyebrow, `Playfair Display` heading, subtitle, optional action slot |
| `PageHeader` | `layout/PageHeader.tsx` | Breadcrumb + title + subtitle + right meta/count slot (`product_listing` style) |
| `Header` | `layout/Header.tsx` | Announcement bar, sticky nav bar, expandable search panel, mobile drawer |
| `Footer` | `layout/Footer.tsx` | 4-column Stitch footer + copyright & payment methods strip |
| `MainLayout` | `layout/MainLayout.tsx` | Storefront shell (`Header` + `<main>` + `Footer`) |
| `AuthLayout` | `layout/AuthLayout.tsx` | Stitch split-card auth layout (`customer_login` style) |
| `AdminLayout` | `layout/AdminLayout.tsx` | Placeholder fixed `w-64` sidebar + sticky top bar + mobile drawer (`admin_dashboard` style) |
| `EmptyState` | `common/EmptyState.tsx` | Centered boutique empty card with icon, heading, copy, CTA |
| `LoadingState` | `common/LoadingState.tsx` | Spinner + optional skeleton grid |
| `ErrorState` | `common/ErrorState.tsx` | Accessible error card with retry action |

## 4. Phase 02 Design System Preview Route

- `/design-system` (`src/pages/static/DesignSystemPage.tsx`) — Interactive showcase rendering all tokens, typography scale, basic UI primitives, e-commerce components, and state cards so Phase 02 can be visually compared side-by-side against Stitch references in the browser without implementing final Phase 03 storefront pages.
