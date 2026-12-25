# Authentication & Account Flows — Aesthetic Accessory

## 1. Registration & Email Verification
1. Customer fills `/register` (Full Name, Email, optional BD Phone, Password with strength bar, Confirm Password, Terms checkbox).
2. `signUpWithEmail()` calls `supabase.auth.signUp` with `emailRedirectTo: ${siteUrl}/auth/callback` — **never** sending roles or admin flags.
3. Database trigger `handle_new_user()` inserts `profiles`, `user_roles` (`customer`), default `wishlists`, and `notification_preferences`.
4. If email confirmation is required, UI shows the verification screen with a 60-second resend cooldown (non-enumerating copy so existing emails aren't disclosed).
5. Clicking the email link opens `/auth/callback`, exchanges PKCE `?code=...` (or handles hash/already-verified sessions), displays success or expired-link resend UI.

## 2. Sign In, Redirect Protection & Logout
1. `/login` validates with Zod and calls `signInWithPassword()`.
2. Unverified-email errors show a friendly alert with an inline **Resend verification email** action.
3. `GuestRoute` redirects signed-in users to a validated relative `redirect` target (default `/account`); `getSafeRedirectPath()` rejects protocol-relative or external URLs.
4. `ProtectedRoute` redirects unauthenticated requests from `/account/*` to `/login?redirect=<encodedPath>`.
5. Clicking **Logout** calls `supabase.auth.signOut()`, clears context state, and navigates to `/login`.

## 3. Password Recovery
1. `/forgot-password` calls `resetPasswordForEmail(email, { redirectTo: '${siteUrl}/reset-password' })` with non-enumerating confirmation copy and a 60-second resend cooldown.
2. Opening the recovery link sets a Supabase recovery session and emits `PASSWORD_RECOVERY`.
3. `/reset-password` validates that a live session exists (showing an expired/invalid link fallback if missing or `?error=`/`#error=` is present), enforces strong password rules, calls `updateUser({ password })`, and routes to `/account`.

## 4. Profile, Avatar, Addresses & Orders
- **`/account/profile`:** Updates `full_name`, `phone`, `date_of_birth` on `public.profiles`; uploads/replaces/removes images in `avatars/{uid}/avatar-{ts}.{ext}` (validated JPG/PNG/WebP, max 2 MB).
- **`/account/addresses`:** Full CRUD on `public.addresses` with Bangladesh 8 Divisions → Districts dropdown, `home`/`office`/`other` labels, default address toggling, and confirmation dialog before delete.
- **`/account/orders`:** Live read-only query of the signed-in user's `orders` (with honest `no_orders_yet` empty state until Phase 08 checkout activates).
- **`/account/settings`:** Change password, persist `notification_preferences`, inspect email verification badge, and sign out.
