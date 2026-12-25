# Phase 05 Implementation Plan — Authentication & Customer Account System

## 1. Existing Infrastructure Reused (Zero Duplication)
- **Live Supabase project:** `aesthetic-accessory` (`bvloasjlfxspghgzumjc`, PostgreSQL `17.12.0.012`).
- **Existing triggers reused:** `on_auth_user_created` (`handle_new_user`), `on_auth_user_email_updated` (`handle_auth_user_email_sync`), `trg_profiles_protect_columns`, `trg_addresses_single_default`.
- **Forward-only migration already applied:** `supabase/migrations/20261225000009_addresses_division.sql` (adds nullable `addresses.division text`).
- **Existing storage bucket reused:** `avatars` (`public=true`, max `2 MB`, MIME `jpeg`/`png`/`webp`, folder-scoped `{auth.uid()}/...` RLS).
- **Existing UI components reused:** `AuthLayout`, `MainLayout`, `Header`, `Footer`, `Button`, `Input`, `Label`, `Checkbox`, `Textarea`, `Badge`, `Dialog`, `DropdownMenu`, `EmptyState`, `LoadingState`.

## 2. Stitch Screen → Route Mapping

| Stitch Screen | React Page | Route | Guard |
| --- | --- | --- | --- |
| `customer_login` | `LoginPage` | `/login` | `GuestRoute` |
| `customer_registration` | `RegisterPage` | `/register` | `GuestRoute` |
| `forgot_password` | `ForgotPasswordPage` | `/forgot-password` | `GuestRoute` |
| *(callback state)* | `AuthCallbackPage` | `/auth/callback` | Public |
| *(verification prompt)* | `VerifyEmailPage` | `/verify-email` | Public |
| *(recovery completion)* | `ResetPasswordPage` | `/reset-password` | Recovery session |
| `my_account_dashboard` | `AccountDashboardPage` | `/account` | `ProtectedRoute` |
| `edit_profile` | `ProfilePage` | `/account/profile` | `ProtectedRoute` |
| `address_book` | `AddressesPage` | `/account/addresses` | `ProtectedRoute` |
| `my_orders` / `no_orders_yet` | `OrdersPage` | `/account/orders` | `ProtectedRoute` |
| *(settings/preferences)* | `SettingsPage` | `/account/settings` | `ProtectedRoute` |

## 3. Modules & Upgrades in This Pass
- `src/components/auth/PasswordInput.tsx` & `PasswordStrength.tsx` — deduplicated password input & meter used across Login, Register, Reset Password, and Settings.
- `src/contexts/AuthContext.tsx` — exposes `user`, `session`, `profile`, `isAuthenticated`, `isLoading`, `isConfigured`, `isRecoveryMode`, `signUp`, `signIn`, `signOut`, `resetPassword`, `updatePassword`, `refreshProfile`, `clearRecoveryMode`.
- `src/pages/auth/VerifyEmailPage.tsx` — dedicated email verification instructions & resend page with 60s cooldown.
- `src/components/layout/Header.tsx` — auth-aware account dropdown (avatar/initials, `Dashboard`, `My Profile`, `My Orders`, `Saved Addresses`, `Account Settings`, `Logout`) when signed in, plus clean `Login` / `Register` links in mobile drawer when logged out.
- `docs/authentication/CUSTOMER_ACCOUNT_GUIDE.md` — end-user & developer guide.

## 4. Database Dependencies & Test Plan
- **Tables:** `profiles`, `user_roles`, `addresses`, `orders`, `order_items`, `wishlists`, `notification_preferences`.
- **QA:**
  1. Unauthenticated viewport sweep (`1440×900`, `768×1024`, `390×844`, `320×700`) + validation + redirects.
  2. Live authenticated E2E browser walkthrough using temporary test accounts (created strictly for QA and deleted immediately after): login, session reload persistence, Header dropdown + avatar, Dashboard, Profile update + real `avatars` Storage upload/replace/remove, Address CRUD + Set Default + Delete confirm, Orders empty state, Settings preference save, Logout blocking `/account/*`.
  3. Two-user cross-account PostgreSQL RLS isolation test (already passed; re-verified cleanup `0` leftover users/rows/storage objects).
  4. Real SMTP inbox email delivery remains honestly marked **NOT VERIFIED** until custom SMTP / Dashboard redirect URLs are configured and an inbox message is confirmed.
