# Database Security & RLS — Authentication System

## 1. Security Boundaries
- **Credentials & Passwords:** Stored exclusively inside Supabase Auth (`auth.users`). Never stored in `public.profiles` or `public.auth_activity_logs`.
- **Role Source of Truth:** `public.user_roles` (`customer`, `staff`, `admin`), checked via `SECURITY DEFINER` non-enumerable helpers (`current_user_has_role`, `is_admin`, `is_admin_or_staff`) with `SET search_path = ''`.
- **Client-Editable Metadata:** `user_metadata` is **never** used for authorization.
- **Service Role Key:** Never referenced or bundled in browser code.

## 2. Profile Protection (`public.profiles`)
- One row per `auth.users(id)` (`ON DELETE CASCADE`).
- Trigger `trg_profiles_protect_columns` prevents non-admin updates to `id`, `created_at`, `email`, and (via migration `000014`) `phone_verified_at`.
- RLS enforces ownership (`(select auth.uid()) = id` for customer read/update; staff/admin read via `is_admin_or_staff()`).

## 3. Authentication Activity Logs (`public.auth_activity_logs` — Migration `000014`)
- Stores immutable audit events (`event_type`, `auth_method`, `status`, sanitized `metadata`, `created_at`).
- Strips keys matching `password`, `otp`, `code`, `token`, `access_token`, `refresh_token`, `secret`, `authorization` inside `public.log_auth_event()`.
- RLS allows **only `is_admin_or_staff()` to SELECT**. No direct client `INSERT`, `UPDATE`, or `DELETE` grants.

## 4. Account Deletion Requests (`public.account_deletion_requests` — Migration `000014`)
- Unique partial index limits each user to **at most 1 `pending` request**.
- Customers can only `INSERT` their own `pending` row, `SELECT` their own row, or `UPDATE` their own `pending` row to `cancelled`.
- Only `is_admin()` may update requests to `under_review`, `approved`, `rejected`, or `completed`.
- Financial `orders` and `payments` records are preserved per audit requirements.

## 5. Storage (`avatars`)
- Max file size `2 MB`, allowed MIME types `image/jpeg`, `image/png`, `image/webp`.
- Uploaded under `${userId}/avatar-<timestamp>.<ext>` with user-folder scoped RLS policies.
