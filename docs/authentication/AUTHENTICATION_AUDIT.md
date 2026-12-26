# Authentication Audit — Aesthetic Accessory

**Date:** 2026-12-25  
**Supabase Project:** `bvloasjlfxspghgzumjc` (`ap-south-1`, PostgreSQL 17)

## 1. Original Problems Identified

| Area | Finding | Root Cause |
| --- | --- | --- |
| Registration email delivery (`422`) | All signups failed with `422 hook_timeout_after_retry` | Supabase Auth **Send Email Hook** was enabled and pointing to unreachable `https://aestheticaccessory.com` (`dial tcp: no such host`). Fixed manually by disabling the hook. |
| Email rate limit (`429`) | Retries failed with `429 over_email_send_rate_limit` | Built-in Supabase SMTP enforces a `2 emails/hour` cap across the project; earlier hook-failing attempts consumed the hourly quota. |
| Vercel deployment error | Deployed site showed `"Authentication service is not configured yet."` | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` were missing in Vercel build-time Environment Variables (local `.env.local` had all required keys). |
| Generic signup error copy | `mapAuthError()` returned a vague fallback for hook/SMTP failures | Did not map `hook`, `send-email`, `smtp`, or `otp` errors explicitly. |
| Admin post-login redirect | `LoginPage.tsx` always sent users to `/account` without checking staff role | Did not call `is_admin_or_staff()` when no explicit `?redirect=` parameter was present. |
| Change Password security gap | `SettingsPage.tsx` called `updateUser({ password })` without reauthenticating | Did not verify the user's current password before setting a new password. |
| Logout cache cleanup | `AuthContext.signOut()` cleared React state but not TanStack Query caches | Private cached `['account']`, `['orders']`, `['checkout']`, and `['admin']` queries could linger in memory. |
| Missing Email OTP UI | No `/verify-otp` route or Email OTP tab on `/login` | Only confirmation links existed previously. |
| Missing Account Lifecycle pages | No `/account/security`, `/account/change-password`, `/account/sessions`, `/account/notifications`, or `/account/delete` | Settings were bundled into a single `SettingsPage.tsx` without email change, phone status, global sign-out, or deletion requests. |

## 2. Existing Infrastructure Preserved (Not Duplicated)
- `AuthContext.tsx`, `useAuth.ts`, `ProtectedRoute.tsx`, `GuestRoute.tsx`, `AdminRoute.tsx`
- `public.profiles`, `public.user_roles`, `public.notification_preferences`, `public.addresses`
- Triggers: `on_auth_user_created` (`handle_new_user()`), `on_auth_user_email_updated` (`handle_auth_user_email_sync()`), `trg_profiles_protect_columns`
- Role RPCs: `current_user_has_role`, `is_admin`, `is_admin_or_staff`
- `avatars` Storage bucket with user-folder scoped policies

## 3. Database & Trigger Status
Live inspection confirmed zero schema defects on `public.profiles`, `public.user_roles`, `public.wishlists`, and `public.notification_preferences`. No signup SQL errors appeared in `postgres_logs`.
