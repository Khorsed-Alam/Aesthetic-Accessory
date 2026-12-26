# Session Management — Aesthetic Accessory

## 1. How Sessions Work
- Managed natively by `@supabase/supabase-js` with persistent storage and automatic token refresh.
- `AuthContext.tsx` subscribes to `supabase.auth.onAuthStateChange()` and defers `fetchProfile(uid)` outside the synchronous callback to prevent auth deadlocks.
- Password recovery links trigger `PASSWORD_RECOVERY` and flag `isRecoveryMode` so `/reset-password` handles recovery safely.

## 2. Route Protection
- **`ProtectedRoute`:** Redirects unauthenticated users to `/login?redirect=<encodedPath>` and unconfirmed users (`!email_confirmed_at`) to `/verify-email?email=...`.
- **`GuestRoute`:** Redirects authenticated users away from `/login`, `/register`, and `/forgot-password` (using `getSafeRedirectPath` to block open redirects).
- **`AdminRoute`:** Verifies staff/admin membership via `public.is_admin_or_staff()` RPC and displays **Access Restricted** for regular customers.
- **Role-Aware Login Redirect:** When no explicit `?redirect=` is provided, `LoginPage` and `VerifyOtpPage` call `checkCurrentUserIsStaff()` and route admins/staff to `/admin` and customers to `/account`.

## 3. Session UI (`/account/sessions`)
- Displays **real** Supabase session metadata: sign-in method (`app_metadata.provider`), `last_sign_in_at`, token `expires_at`, and `created_at`.
- Honestly states that Supabase client SDKs do **not** expose other devices' sessions or IP histories (no fabricated device lists).
- Actions:
  - **Sign Out This Device** (`signOut({ scope: 'local' })`)
  - **Sign Out All Devices** (`signOut({ scope: 'global' })`) — revokes refresh tokens across all browsers/devices.
- Both actions clear React state **and** TanStack Query private caches (`['account']`, `['orders']`, `['checkout']`, `['admin']`).
