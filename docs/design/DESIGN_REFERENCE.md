# Stitch Design Reference — Aesthetic Accessory

**Single source of truth:** All 49 Google Stitch HTML screen exports + `image_96ebd1.png/screen.png` + `aesthetic_accessory_design_system.md` at the repository root.

---

## 1. Inspection Summary

- **Total HTML screens inspected:** `49` (`*/code.html`)
- **Responsive viewport meta (`width=device-width`):** `49 / 49`
- **Screens with `<header>`:** `49 / 49`
- **Screens with `<footer>`:** `43 / 49` (6 without footer: 5 admin screens + `quick_view_modal`)
- **Missing local image references:** `0` across all 49 HTML exports
- **Color & font consistency:** All `49 / 49` screens share the exact same Tailwind config (`primary: #9D3C60`, `surface: #FFFAFC`) and identical Google Fonts (`Playfair Display`, `Poppins`, `Source Code Pro`).

---

## 2. Complete Screen Inventory

| Category | Stitch Folders | Images | Notes |
| --- | --- | ---: | --- |
| **Storefront** | `homepage`, `women_s_collection`, `kids_collection`, `new_arrivals`, `best_sellers`, `special_offers_discounts` | 12, 9, 6, 10, 10, 9 | Full header + footer |
| **Catalog & Product** | `product_listing`, `category_listing`, `search_results`, `product_details`, `elegant_pearl_necklace_product_details`, `quick_view_modal`, `customer_reviews` | 7, 8, 5, 7, 7, 6, 3 | `quick_view_modal` has no footer |
| **Cart & Checkout** | `shopping_bag`, `wishlist`, `checkout_step_1_information`, `checkout_step_2_delivery_payment`, `order_confirmation` | 3, 4, 3, 3, 3 | Full header + footer |
| **Auth & Account** | `customer_login`, `customer_registration`, `forgot_password`, `my_account_dashboard`, `edit_profile`, `address_book`, `my_orders`, `order_details`, `order_tracking` | 1, 0, 0, 2, 1, 0, 5, 2, 3 | Split-card auth layout in `customer_login` |
| **Info & Policies** | `about_us`, `contact_us`, `frequently_asked_questions`, `privacy_policy`, `shipping_delivery_policy`, `return_exchange_policy`, `terms_conditions` | 4, 0, 0, 0, 0, 0, 0 | Full header + footer |
| **Admin** | `admin_dashboard`, `admin_product_management`, `admin_order_management`, `admin_customer_management`, `admin_store_settings_content_management` | 4, 6, 2, 0, 9 | Fixed `w-64` sidebar + sticky top bar, no storefront footer |
| **UI States** | `404_page_not_found`, `general_loading_state`, `empty_shopping_cart`, `empty_wishlist`, `no_orders_yet`, `no_search_results`, `network_error`, `product_out_of_stock`, `payment_failed`, `successful_form_submission` | 0 each | Centered boutique state cards |
| **Brand Artwork** | `image_96ebd1.png/screen.png` | 1 | Bangla slogan graphic: `ছোটদের হাসি, বড়দের আস্থা।` |

---

## 3. Documented Gaps & Missing References

1. **No separate mobile-only artboards (`390px` exports):** Mobile responsiveness is encoded via Tailwind responsive utilities (`sm:`, `md:`, `lg:`) inside the 49 HTML screens (single-column hero, `lg:hidden` menu drawer, 2-column mobile product/category grids).
2. **Missing `components/*.html` sticker sheets:** `aesthetic_accessory_design_system.md` references `@components/{badge,button,card,input-field,searchbar}.html`, which are not present in the repository. Canonical component styles were extracted directly from the 49 `*/code.html` screens.
3. **No standalone brand logo SVG:** Stitch exports render a circular Soft Blush (`#F8D7E3`) badge with a diamond/gem icon next to the `Playfair Display` wordmark `Aesthetic Accessory`. We replicate this with Lucide `Gem`.
4. **Placeholder contact/social details:** Real business phone, email, address, and social profile URLs are not provided; footer and layouts use clearly marked placeholders until configured.
5. **Icon library adaptation:** Raw Stitch HTML loads `Material Symbols Outlined` (`wght 300`). Per the approved project stack, React components use `lucide-react` (`strokeWidth={1.5}`) with equivalent minimal line aesthetics.
6. **Tagline standardization:** Stitch HTML uses `"Little Charms, Endless Elegance."`; per project decision, shared brand constants and footer standardize on `"ছোটদের হাসি, বড়দের আস্থা।"` / `"Where Beauty Meets Trust."`.

---

## 4. Layout Proportions & Image Aspect Ratios

- **Container max width:** `1280px` (`max-w-7xl`), horizontal padding `16px` mobile (`px-4`), `32px` desktop (`lg:px-8`).
- **Section rhythm:** `48px` mobile (`py-12`), `72px` desktop (`lg:py-18`).
- **Hero image:** `aspect-[4/3]`, `rounded-xl` (`24px`), `1px` `outline-variant` border.
- **Category cards & product cards:** `aspect-square`, `rounded-lg` (`16px`) outer card, `bg-surface-container-low` (`#FCEAF0`) image backdrop.
- **Auth split card:** `max-w-6xl`, 12-column grid (`6` image / `6` form), `rounded-xl`, `aspect-[4/3]` image on mobile.
- **Admin shell:** Fixed `256px` (`lg:w-64`) sidebar + sticky top bar (`bg-surface-bright`, `border-b border-outline-variant`).
