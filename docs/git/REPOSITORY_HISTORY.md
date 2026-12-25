# Repository History — Aesthetic Accessory

## Transparency Note on History Reconstruction

When repository organization began:
- `origin/main` contained a single commit (`2307e90 first commit`) holding the 205 Google Stitch HTML/PNG reference screens and design specification (`aesthetic_accessory_design_system.md`).
- All 259 application, Supabase migration, Edge Function, and documentation files built across Phases 01–09, the 6-scene animated splash screen, and the announcement marquee existed as untracked working-tree files.

To preserve the published initial commit unchanged while giving the repository a clean, reviewable branch structure:
1. **`main` (`2307e90`) was left completely untouched** — zero history rewriting, zero force-pushing.
2. **`develop` (`92e5f0c`) was assembled retroactively** from the completed Phases 01–08 working files via eight domain-grouped feature branches (`feature/project-foundation` through `feature/order-management`) merged with `--no-ff`. `.gitattributes` (`eol=lf`) was added so line endings stay consistent across operating systems.
3. **Ongoing and newly completed features were kept as open, unmerged PR branches off `develop`** for review:
   - `feature/payment-gateways` (`5096d80`)
   - `fix/payment-security` (`6dfa950`, branched from `feature/payment-gateways`)
   - `feature/animated-splash-screen` (`82d5c0b`)
   - `docs/database-architecture` (`7aec699`)
   - `docs/payment-documentation` (`e3c0030`)
   - `docs/project-documentation` (contains this document and `GIT_REPOSITORY_REPORT.md`)

## Verified Commit Log (Before Final Docs Commit)

```text
2307e90 (origin/main, main) first commit
33e17c0 Set up Vite, TypeScript, Tailwind, and linting config
b369ff9 Configure base theme tokens, Supabase client, and UI primitives
11ae954 (feature/project-foundation) Add initial PostgreSQL schema migrations and starter seed data
13d2a0b Merge feature/project-foundation into develop
668261f Add shared header, footer, and page shell layouts
9700afe Add scrolling marquee to the header announcement bar
db6fff9 Add storefront collections, FAQs, policies, and category cards
fdc849c (feature/storefront-ui) Build homepage, collections, static pages, and storefront routes
06821f7 Merge feature/storefront-ui into develop
787712e Add division column to saved customer addresses
dccbb33 Add Supabase auth context, route guards, and validation schemas
fe0c197 (feature/authentication) Build login, registration, password reset, and customer account pages
7c8c5bf Merge feature/authentication into develop
003b786 Add catalog queries, data mappers, and price helpers
ee96f61 Add product cards, filters, search bar, and quick view modal
6206f5f (feature/product-catalog) Build shop listing, product details, and search pages
3770cea Merge feature/product-catalog into develop
5681595 Add product form schema and admin catalog service
142ee08 (feature/admin-products) Build admin layout, product table, and image upload form
50c3fa7 Merge feature/admin-products into develop
44fabdd Add cart stock validation trigger and wishlist privacy fixes
453e51e Add Zustand cart and wishlist stores with login merge sync
e765de4 (feature/cart-wishlist) Wire cart page, wishlist page, and product action buttons
4992c2c Merge feature/cart-wishlist into develop
c2f6b6e Add coupon checks and atomic place_order RPC
b82b6ab Add Bangladesh districts, checkout schema, and order service
e603365 (feature/checkout) Build two-step checkout and order confirmation pages
33df479 Merge feature/checkout into develop
77bde71 Add customer order history, tracking steps, and cancellation
bcf5fb8 (feature/order-management) Add admin order list, status updates, and staff notes
92e5f0c (origin/develop, develop) Merge feature/order-management into develop

--- Open Unmerged PR Branches off develop ---
e58555d Add payment gateway schema, webhook logs, and verification RPCs
e61944d Add Edge Functions for SSLCOMMERZ, bKash, Nagad, and aamarPay
976a4a1 Add frontend payment adapters and status verification helpers
4a2e0c7 Connect checkout, order retry, and return pages to payment gateways
5096d80 (origin/feature/payment-gateways, feature/payment-gateways) Add admin payments dashboard and transaction detail view
7614def Grant SELECT on new payment columns and revoke anon privileges
6dfa950 (origin/fix/payment-security, fix/payment-security) Scroll checkout notice into view when sandbox secrets are missing
0dfd983 Add 6-scene splash screen keyframes and reduced-motion styles
82d5c0b (origin/feature/animated-splash-screen, feature/animated-splash-screen) Add luxury gemstone splash screen and callback route bypass
7aec699 (origin/docs/database-architecture, docs/database-architecture) Add Supabase database schema, RLS audit, and storage docs
e3c0030 (origin/docs/payment-documentation, docs/payment-documentation) Add payment architecture, gateway setup, webhook security, and test docs
1dc5c45 Add project README, progress tracker, and phase reports
338f149 Add architecture overview and design, storefront, auth, cart, and checkout docs
```
