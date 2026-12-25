# Authentication Security Checklist — Aesthetic Accessory

## 1. Controls Enforced
- **Zero mock authentication:** All sign-up, login, verification, recovery, profile, address, preference, and order reads use live Supabase Auth / PostgreSQL (`bvloasjlfxspghgzumjc`).
- **Publishable key only:** Browser code reads only `VITE_SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_ANON_KEY`. Zero `service_role` keys or secrets exist in `src/` or `dist/`.
- **Role assignment server-side only:** Client signup payloads omit `role` and `is_admin`. `public.handle_new_user()` hardcodes `'customer'::public.app_role`. `user_roles` writes require `is_admin()`.
- **Privileged profile columns locked:** `updateProfile()` sends only `full_name`, `phone`, `date_of_birth`. `trg_profiles_protect_columns` additionally locks `id`, `email`, and `created_at` on non-admin updates.
- **Customer ownership scoping:** Every `account.service.ts` query filters by `.eq('user_id', userId)` in addition to PostgreSQL RLS (`user_id = (select auth.uid())`).
- **Open-redirect protection:** `getSafeRedirectPath()` rejects `//`, `\`, and non-`/` targets before redirecting after login.
- **Safe error mapping:** `mapAuthError()` strips raw database/Auth internals from user-facing banners.
- **Account-enumeration mitigation:** Duplicate registration and password-reset responses use non-revealing wording.
- **Avatar upload safety:** Enforces `image/jpeg`, `image/png`, `image/webp` MIME types, `<= 2 MB` size limit, `{uid}/` folder prefix, and cleans up orphaned uploads if profile update fails.
- **No `user_metadata` in authorization:** All RLS policies and helpers check `public.user_roles` + `auth.uid()`, never JWT `user_metadata`.

## 2. Live RLS Test Results (Phase 05)
See [PHASE_05_REPORT.md](../../PHASE_05_REPORT.md) for the exact executed two-user RLS verification results (cross-user `profiles`, `addresses`, `orders`, `user_roles` escalation attempt, and `profiles.email` immutability test — run transactionally or with temporary QA users cleaned up immediately afterwards).
