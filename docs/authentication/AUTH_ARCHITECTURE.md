# Authentication Architecture — Aesthetic Accessory (Phase 05)

## 1. Core Layers
- **Supabase Client:** [src/lib/supabase.ts](../../src/lib/supabase.ts) — typed with generated [src/types/database.types.ts](../../src/types/database.types.ts); accepts `VITE_SUPABASE_PUBLISHABLE_KEY` or legacy `VITE_SUPABASE_ANON_KEY`.
- **Validation Schemas:** [src/schemas/auth.schema.ts](../../src/schemas/auth.schema.ts) — Zod rules for login, registration, password strength, forgot/reset password, profile editing, Bangladesh addresses, and `getSafeRedirectPath()`.
- **Service Layer:**
  - [src/services/auth.service.ts](../../src/services/auth.service.ts) — wraps `signUp`, `signInWithPassword`, `signOut`, `resend`, `resetPasswordForEmail`, `updateUser`, `exchangeCodeForSession`, and safe error mapping (`mapAuthError`).
  - [src/services/account.service.ts](../../src/services/account.service.ts) — explicit typed queries for `profiles`, `avatars` Storage bucket, `addresses`, `orders` summary, and `notification_preferences`.
- **Global Session State:** [src/contexts/AuthContext.tsx](../../src/contexts/AuthContext.tsx) + [src/hooks/useAuth.ts](../../src/hooks/useAuth.ts) — single `onAuthStateChange` subscription with proper unmount cleanup, mounted once inside [src/contexts/AppProviders.tsx](../../src/contexts/AppProviders.tsx).
- **Route Guards:** [ProtectedRoute.tsx](../../src/components/auth/ProtectedRoute.tsx), [GuestRoute.tsx](../../src/components/auth/GuestRoute.tsx), and [AuthLoading.tsx](../../src/components/auth/AuthLoading.tsx).
- **Layouts & Pages:**
  - Guest & Callback routes under `AuthLayout`: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`.
  - Protected routes under `MainLayout` → `ProtectedRoute` → `AccountLayout`: `/account`, `/account/profile`, `/account/addresses`, `/account/orders`, `/account/settings`.

## 2. Database Integration (No Duplicate Triggers)
Uses the existing live Phase 04 database (`bvloasjlfxspghgzumjc`) plus one forward-only non-breaking migration (`20261225000009_addresses_division.sql` adding nullable `addresses.division text`):
- `on_auth_user_created` → `public.handle_new_user()` provisions `profiles`, `user_roles` (`'customer'`), default `wishlists`, and `notification_preferences`.
- `on_auth_user_email_updated` → `public.handle_auth_user_email_sync()` keeps `profiles.email` synced.
- `trg_profiles_protect_columns` blocks non-admins from mutating `id`, `created_at`, or `email`.
- `trg_addresses_single_default` guarantees at most one default address per customer.
- `storage.objects` `avatars` bucket enforces `{auth.uid()}/...` folder-scoped writes and deletes.

## 3. Session Event Handling
`AuthContext` processes: `INITIAL_SESSION`, `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `PASSWORD_RECOVERY`, and `USER_UPDATED`. Profile reads are deferred via `setTimeout(..., 0)` outside the synchronous Supabase auth listener to prevent client lock contention.
