# Storage Configuration — Aesthetic Accessory (Live Verified)

Audited live on Supabase project `bvloasjlfxspghgzumjc` (`storage.buckets` and `storage.objects` policies) on `2026-12-25`.

## 1. Bucket Inventory (6 Buckets, `0` Uploaded Objects)

| Bucket Name | Public | Max File Size | Allowed MIME Types | Upload (`INSERT`) | Read (`SELECT`) | Update (`UPDATE`) | Delete (`DELETE`) |
| --- | :---: | ---: | --- | --- | --- | --- | --- |
| `product-images` | Yes | 5 MB (`5,242,880`) | `jpeg`, `png`, `webp`, `avif` | Admin / staff | Public (`anon`, `authenticated`) | Admin / staff | Admin / staff |
| `category-images` | Yes | 5 MB (`5,242,880`) | `jpeg`, `png`, `webp`, `avif` | Admin / staff | Public (`anon`, `authenticated`) | Admin / staff | Admin / staff |
| `banners` | Yes | 8 MB (`8,388,608`) | `jpeg`, `png`, `webp`, `avif` | Admin / staff | Public (`anon`, `authenticated`) | Admin / staff | Admin / staff |
| `site-assets` | Yes | 5 MB (`5,242,880`) | `jpeg`, `png`, `webp`, `svg+xml`, `x-icon` | Admin / staff | Public (`anon`, `authenticated`) | Admin / staff | Admin / staff |
| `avatars` | Yes | 2 MB (`2,097,152`) | `jpeg`, `png`, `webp` | Owner (`{uid}/...`) | Public (`anon`, `authenticated`) | Owner (`{uid}/...`) | Owner (`{uid}/...`) or Admin |
| `review-images` | Yes* | 5 MB (`5,242,880`) | `jpeg`, `png`, `webp` | Owner (`{uid}/...`) | Metadata: Staff, owner, or approved review | *(none — immutable)* | Owner (`{uid}/...`) or Admin / staff |

## 2. Live `storage.objects` Policies (11 Total)
- **Catalog buckets (`product-images`, `category-images`, `banners`, `site-assets`):**
  - `storage_public_catalog_read` (`SELECT`)
  - `storage_public_catalog_insert_staff` (`INSERT`)
  - `storage_public_catalog_update_staff` (`UPDATE` — supports upsert)
  - `storage_public_catalog_delete_staff` (`DELETE`)
- **Avatars:**
  - `storage_avatars_read` (`SELECT`)
  - `storage_avatars_insert_own` (`INSERT`)
  - `storage_avatars_update_own` (`UPDATE` — supports upsert)
  - `storage_avatars_delete_own` (`DELETE` — owner or `is_admin()`)
- **Review images:**
  - `storage_review_images_read` (`SELECT`)
  - `storage_review_images_insert_own` (`INSERT`)
  - `storage_review_images_delete_own_or_staff` (`DELETE`)

## 3. Important Security Caveats
- **\*`review-images` public URL bypass:** Because `public = true`, anyone who guesses or obtains a direct `/object/public/review-images/...` URL can fetch the file even if the parent review is still `pending`, bypassing Storage `SELECT` RLS metadata checks. Before enabling customer photo uploads in Phase 06, decide whether to switch `review-images` to `public = false` (signed URLs) or copy approved photos to a separate public bucket.
- **`site-assets` SVG uploads:** Allowed only for authenticated `admin`/`staff` roles. Always serve trusted SVG assets only.
- **Current Phase 03 media:** Phase 03 storefront currently serves deduplicated Stitch PNGs from local `public/images/stitch/` (~17 MB total). Uploading optimized WebP/AVIF copies to `product-images`, `category-images`, `banners`, and `site-assets` is planned for Phase 06/10.
