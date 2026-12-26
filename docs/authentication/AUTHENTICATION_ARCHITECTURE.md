# Authentication Architecture — Aesthetic Accessory

## 1. Design Principles
- **Single Source of Truth:** Supabase Auth (`auth.users`) owns credentials, passwords, email confirmation state, and JWT sessions.
- **Authoritative RBAC:** `public.user_roles` (`customer`, `staff`, `admin`) — never duplicated as a writable column on `public.profiles` and never read from client-editable `user_metadata`.
- **Layered Separation:**
  - `src/schemas/auth.schema.ts` — Zod validation schemas (email, BD phone, password policy, OTP, reauthenticated password change, deletion confirmation, safe relative redirect validator).
  - `src/services/auth.service.ts` — Supabase Auth operations, `checkCurrentUserIsStaff()`, non-blocking `logAuthActivity()`, centralized `mapAuthError()`.
  - `src/services/account.service.ts` — Profile, avatar Storage, preferred language, addresses, notification preferences, orders summary, and deletion requests.
  - `src/contexts/AuthContext.tsx` — Session listener (`onAuthStateChange`), `PASSWORD_RECOVERY` handling, deferred profile loading, TanStack Query private cache clearing on sign-out.
  - `src/components/auth/*` — `ProtectedRoute`, `GuestRoute`, `AdminRoute`, `AuthLoading`, `PasswordInput`, `PasswordStrength`, `OtpInput`.

## 2. Route Map

| Route | Guard | Purpose |
| --- | --- | --- |
| `/login` | `GuestRoute` | Email + Password, Email OTP request tab, honest Phone OTP pending notice, admin redirect |
| `/register` | `GuestRoute` | Full signup with BD phone validation, password strength, terms, OTP link |
| `/verify-email` | Public | Confirmation instructions, resend cooldown, already-verified state |
| `/verify-otp` | Public | 6-digit Email OTP verification (`shouldCreateUser: false`) |
| `/forgot-password` | `GuestRoute` | Password recovery email request |
| `/reset-password` | Public | Recovery session password reset |
| `/auth/callback` | Public | PKCE `?code=` exchange, expired-link handling |
| `/account` | `ProtectedRoute` | Customer dashboard |
| `/account/profile` | `ProtectedRoute` | Profile edit, avatar upload/remove, preferred language, member since |
| `/account/addresses` | `ProtectedRoute` | Saved Bangladesh delivery addresses |
| `/account/orders` | `ProtectedRoute` | Customer order history |
| `/account/orders/:id` | `ProtectedRoute` | Customer order tracking & details |
| `/account/settings` | `ProtectedRoute` | Modular Account Settings hub |
| `/account/security` | `ProtectedRoute` | Verified email change, phone update (SMS OTP pending), quick security links |
| `/account/change-password` | `ProtectedRoute` | Reauthenticated password change (verifies current password) |
| `/account/sessions` | `ProtectedRoute` | Active session metadata, local & global sign-out |
| `/account/notifications` | `ProtectedRoute` | Channel preferences (`public.notification_preferences`) |
| `/account/delete` | `ProtectedRoute` | Account deletion request workflow (`public.account_deletion_requests`) |
| `/admin/*` | `AdminRoute` | Staff/Admin portal guarded by `public.is_admin_or_staff()` |
