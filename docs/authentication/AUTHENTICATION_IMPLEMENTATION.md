# Authentication Implementation — Aesthetic Accessory

## 1. Files Created
- [OtpInput.tsx](file:///f:/Aesthetic%20Accessory/src/components/auth/OtpInput.tsx) — Accessible 6-digit numeric OTP input (auto-focus, backspace, arrow navigation, clipboard paste).
- [VerifyOtpPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/auth/VerifyOtpPage.tsx) — Email OTP request/verify flow using `signInWithOtp` and `verifyOtp` with 60s resend cooldown.
- [SecurityPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/SecurityPage.tsx) — Verified email change request, BD phone update (with honest SMS OTP pending notice), quick links.
- [ChangePasswordPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/ChangePasswordPage.tsx) — Current-password reauthentication + password strength meter + `updateUser`.
- [SessionsPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/SessionsPage.tsx) — Active session metadata + local (`scope: 'local'`) & global (`scope: 'global'`) sign-out.
- [NotificationsPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/NotificationsPage.tsx) — Dedicated notification channel preferences.
- [DeleteAccountPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/DeleteAccountPage.tsx) — Intentional `DELETE` confirmation + real deletion request submission/cancellation with financial retention notice.
- [20261225000014_auth_security_and_account_lifecycle.sql](file:///f:/Aesthetic%20Accessory/supabase/migrations/20261225000014_auth_security_and_account_lifecycle.sql) — Forward-only migration adding `preferred_language`, `phone_verified_at`, `auth_activity_logs`, `log_auth_event()`, and `account_deletion_requests`.

## 2. Files Updated
- [auth.schema.ts](file:///f:/Aesthetic%20Accessory/src/schemas/auth.schema.ts) — Added `changePasswordSchema`, `emailOtpRequestSchema`, `emailOtpVerifySchema`, `changeEmailSchema`, `changePhoneSchema`, `deleteAccountRequestSchema`.
- [auth.service.ts](file:///f:/Aesthetic%20Accessory/src/services/auth.service.ts) — Added `sendEmailOtp`, `verifyEmailOtp`, `verifyCurrentPassword`, `changeUserPasswordSecurely`, `requestEmailChange`, `signOutUser(scope)`, `checkCurrentUserIsStaff`, `logAuthActivity`, and OTP/hook/SMTP error mapping.
- [account.service.ts](file:///f:/Aesthetic%20Accessory/src/services/account.service.ts) — Added `updatePreferredLanguage`, `fetchLatestDeletionRequest`, `submitDeletionRequest`, `cancelDeletionRequest` with graceful fallback when migration `000014` is not yet applied live.
- [AuthContext.tsx](file:///f:/Aesthetic%20Accessory/src/contexts/AuthContext.tsx) — Added OTP, `changePassword`, `changeEmail`, scoped `signOut`, non-blocking audit logging, and TanStack Query private cache clearing on sign-out.
- [LoginPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/auth/LoginPage.tsx) — Added Password / Email OTP tabs, honest Phone OTP pending banner, and automatic `/admin` redirect for staff/admin without `?redirect=`.
- [RegisterPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/auth/RegisterPage.tsx) — Added `Verify with 6-Digit OTP` link on confirmation screen.
- [ProfilePage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/ProfilePage.tsx) — Added verified email badge + link to `/account/security`, Preferred Language (`en`/`bn`) selector, and Member Since date.
- [SettingsPage.tsx](file:///f:/Aesthetic%20Accessory/src/pages/account/SettingsPage.tsx) — Refactored into modular settings hub linking to Security, Change Password, Sessions, Notifications, and Delete Account.
- [AccountLayout.tsx](file:///f:/Aesthetic%20Accessory/src/components/layout/AccountLayout.tsx), [constants.ts](file:///f:/Aesthetic%20Accessory/src/lib/constants.ts), [routes/index.tsx](file:///f:/Aesthetic%20Accessory/src/routes/index.tsx), [database.types.ts](file:///f:/Aesthetic%20Accessory/src/types/database.types.ts).

## 3. Pending Live Database Step
Migration **`20261225000014_auth_security_and_account_lifecycle.sql`** has been authored and verified locally, and **has NOT been applied live yet** because `supabase_mcp` was unavailable in this session after server restart. Run it in **Supabase Dashboard → SQL Editor** to activate `auth_activity_logs`, `account_deletion_requests`, `preferred_language`, and `phone_verified_at`. Until then, existing auth, profile, address, orders, OTP, password change, and session flows degrade gracefully without errors.
