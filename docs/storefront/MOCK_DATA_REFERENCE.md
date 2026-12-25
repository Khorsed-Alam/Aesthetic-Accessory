# Mock Data Reference — Phase 03

All data in `src/data/` is **mock/sample design-preview data** derived from the 49 Google Stitch HTML exports. Zero live inventory counts, sales figures, verified customer reviews, or production payment transactions are claimed.

## 1. Data Modules

| File | Export(s) | Count / Scope |
| --- | --- | --- |
| `src/data/categories.ts` | `MOCK_CATEGORIES`, `HOME_CATEGORIES`, `PRIMARY_CATEGORY_FILTERS`, `COLOR_FILTERS` | 11 categories (8 featured on Home + Anklets + 2 Kids subcategories), 5 color filter swatches |
| `src/data/collections.ts` | `MOCK_COLLECTIONS`, `SAMPLE_COUPONS`, `resolveCollection()` | 5 curated collections (`women`, `kids`, `new-arrivals`, `best-sellers`, `offers`) + dynamic fallback to category metadata; 2 placeholder promo codes (`PINKJOY10`, `FREESHIP`) |
| `src/data/products.ts` | `MOCK_PRODUCTS`, `FEATURED_PRODUCTS`, `HOME_NEW_ARRIVALS`, `HOME_BEST_SELLERS`, `getProductBySlug`, `getProductById`, `getRelatedProducts`, `searchProducts` | 24 curated sample accessories covering Women's & Kids' lines, discounts, variants, low-stock preview, and 1 out-of-stock item (`blush-pearl-hair-claw`) |
| `src/data/testimonials.ts` | `SAMPLE_TESTIMONIALS`, `INSTAGRAM_GALLERY` | 3 placeholder testimonials (labeled `Sample Review`), 6 gallery tiles |
| `src/data/navigation.ts` | `POPULAR_SEARCH_TERMS`, `STOREFRONT_DESTINATION_LINKS` | Popular search chips and storefront links |
| `src/data/faqs.ts` | `FAQ_GROUPS` | 6 topics, 19 Q&A items from `frequently_asked_questions/code.html` (adapted honestly to Phase 03 status) |
| `src/data/policies.ts` | `POLICY_DOCUMENTS` | 4 placeholder policy docs (`shipping-policy`, `return-policy`, `privacy-policy`, `terms`) |

## 2. Deduplicated Stitch Image Assets (`public/images/stitch/`)

All images were extracted verbatim from the supplied Google Stitch HTML exports and deduplicated by hash (original 49 Stitch directories remain untouched).

| File | Visual Content | Primary Usage |
| --- | --- | --- |
| `stitch-01.png` | Curated rose-gold necklaces, pearl earrings, blush silk ribbon | Hero, New Arrivals banner, Elegant Pearl Necklace, About Us |
| `stitch-02.png` | Delicate rose-gold layered pendant necklace | Necklaces category, Rose Petal Layered Necklace, Heart Pendant |
| `stitch-03.png` | Rose-gold chain bracelets and pearl bangles | Bracelets category, Aurora Bracelet, Twisted Bangle |
| `stitch-04.png` | Pearl drop earrings and rose-gold hoops | Earrings category, Pearl Drop Earrings, Pearl Huggie Hoops |
| `stitch-05.png` | Stackable rose-gold and blush crystal rings | Rings category, Blush Crystal Ring, Midi Ring Set |
| `stitch-06.png` | Blush satin scrunchies and pearl hair clips | Hair Accessories, Scrunchie Trio, Claw Clips, Kids Headband |
| `stitch-07.png` | Kids pastel flower hair clips and beaded bracelets | Kids Accessories, Daisy Clips, Butterfly Clips, Rainbow Bow Pack |
| `stitch-08.png` | Delicate rose-gold beaded chain anklet | Chains/Anklets categories, Dainty Pearl Anklet, Dewdrop Chain |
| `stitch-09.png` | Woman wearing rose-gold necklace and minimalist rings | Women's Collection editorial & banner |
| `stitch-10.png` | Young girl smiling with pastel floral hair clips | Kids Collection editorial & banner |
| `stitch-11.png` | Blush keepsake jewelry gift box tied with ribbon | Gift Items, Keepsake Boxes, Offers banner |
| `stitch-12.png` | Curated rose-gold jewelry, pearl hairpins, blush pouches | Promo Banner, Best Sellers banner, Vine Cuff, Barrette Duo |
| `brand-slogan-bn.png` | Bangla slogan artwork (`ছোটদের হাসি, বড়দের আস্থা।`) | Hero card footer strip |

> **Optimization Note (Non-blocking for Phase 03):** Original Stitch PNGs are ~1.0–1.7 MB each (`~17 MB` total across 13 files). Converting to compressed WebP/AVIF + responsive `srcset` sizes is recommended in Phase 11/12 (Performance & Production Deployment).

## 3. Sample vs Production Placeholders
- Product prices, SKUs, and availability (`in_stock`, `low_stock`, `out_of_stock`) are mock preview values.
- `sampleRating` / `sampleReviewCount` exist on 5 flagship items only and are explicitly labeled `(Sample Rating · ...)` in UI.
- `SAMPLE_TESTIMONIALS` are explicitly labeled `Sample Customer Reviews (Design Placeholders)`.
- `SAMPLE_COUPONS` (`PINKJOY10`, `FREESHIP`) are copyable preview codes; real server-side validation runs in Phase 08/09.
- Contact details (`hello@aestheticaccessory.example`, `+880 1XXX-XXXXXX (placeholder)`, `Dhaka, Bangladesh (placeholder)`) remain placeholders pending verified business details.
