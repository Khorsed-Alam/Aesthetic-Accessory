# RLS & Database Security Audit — Aesthetic Accessory

Audited live on Supabase project `bvloasjlfxspghgzumjc` (`ap-south-1`, Postgres `17.12`) on `2026-12-25`.

## 1. Passed Checks (Live Verified)
- **RLS Coverage:** `46/46` public base tables have `rowsecurity = true` (`0` disabled).
- **Zero Policy-less Tables:** `0` tables in `public` lack RLS policies (`150` `public` policies + `11` `storage` policies = `161` total).
- **No Unsafe JWT Claims / Deprecated Helpers:** `0` policies reference `user_metadata` or deprecated `auth.role()`.
- **No Broad Write Policies:** Only `product_tags_select_public` (`SELECT`, intentionally public catalog read) uses `qual = true`.
- **InitPlan Optimization:** All `auth.uid()` and helper calls inside policies are wrapped in `(select ...)`; **0 `auth_rls_initplan`** and **0 `multiple_permissive_policies`** performance warnings.
- **View Security:** `public.storefront_products` uses `security_invoker = true` (`0` `security_definer_view` warnings).
- **Search Path Protection:** `21/21` functions in `public` explicitly pin `SET search_path = ""`.
- **Column-Level Privilege Hardening:**
  - `products.cost_price`: `anon=false`, `authenticated=false`, `service_role=true` (REST probe returned `HTTP 401`, `42501`).
  - `payments.gateway_response`: `anon=false`, `authenticated=false`, `service_role=true`.
  - `payments` table `SELECT` revoked entirely from `anon` (REST probe returned `HTTP 401`, `42501`).
- **Admin RPC Hardening (Migration `000008`):** `get_admin_product_costs` and `get_admin_payment_gateway_response` revoked from `PUBLIC` and `anon` (REST probe returned `HTTP 401`, `42501`).
- **Inventory RPC Hardening:** `reserve_inventory_item`, `release_inventory_item`, and `commit_inventory_sale` executable ONLY by `service_role`.
- **Cross-User Isolation Verified (Anon REST Probe):**
  - `GET /rest/v1/storefront_products` → `HTTP 200` (returns public sample rows)
  - `GET /rest/v1/orders` → `HTTP 200` `[]`
  - `GET /rest/v1/profiles` → `HTTP 200` `[]`
  - `GET /rest/v1/store_settings` → `HTTP 200` (returns only the `6` `is_public = true` keys; `order_settings` hidden)
  - `GET /rest/v1/rpc/is_admin` → `HTTP 200` `false`
- **Frontend Secret Scan:** Zero `service_role` keys, `sb_secret_` keys, JWTs, or hardcoded gateway secrets in `src/`, `index.html`, or `vite.config.ts`. `.env.local` is gitignored and holds only public `VITE_*` variables (`sb_publishable_*` key).

## 2. Supabase Advisor Findings (Live `get_advisors`)

### Security Advisors (`0` ERROR, `8` WARN — all reviewed)
1. **`0028` — Public Can Execute `SECURITY DEFINER` Function (`3` WARN):**
   - Functions: `public.current_user_has_role(_role)`, `public.is_admin()`, `public.is_admin_or_staff()`.
   - Assessment: **Intentional & non-enumerable.** They take no `user_id` argument, inspect only `auth.uid()`, return `false` for `anon`, and must remain executable by `anon` because `TO anon, authenticated` catalog RLS policies invoke them.
   - Remediation reference: [Supabase lint 0028](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable)
2. **`0029` — Signed-In Users Can Execute `SECURITY DEFINER` Function (`5` WARN):**
   - Functions: the 3 role helpers above plus `get_admin_product_costs(uuid[])` and `get_admin_payment_gateway_response(uuid)`.
   - Assessment: **Intentional.** Both admin RPCs verify `public.is_admin_or_staff()` inside their body and raise `42501` otherwise.
   - Remediation reference: [Supabase lint 0029](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable)

### Performance Advisors (`95` INFO — `0` WARN/ERROR)
- `0005_unused_index` (`95` findings): Expected on a freshly provisioned database before production traffic. Re-evaluate after Phase 11/12 load testing; do NOT drop FK or partial indexes preemptively.
- **0 `unindexed_foreign_keys`**, **0 `auth_rls_initplan`**, **0 `multiple_permissive_policies`**.
- Remediation reference: [Supabase lint 0005](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index)

## 3. Failed / Fixed Issues
- **Prior Phase 04 provisioning fixes (verified still live):** 16 missing FK indexes added, 21 overlapping `FOR ALL` policies split into explicit `INSERT`/`UPDATE`/`DELETE`, `auth.uid()`/`is_admin*()` wrapped in `(select ...)`, and Migration `000008` revoked `PUBLIC`/`anon` `EXECUTE` on admin RPCs.
- **New fixes in this audit:** Generated live TypeScript schema types at `src/types/database.types.ts` and typed `src/lib/supabase.ts` with `Database`. No critical security defects were found in the live schema.

## 4. Remaining Risks & Verification Limitations
1. **`review-images` bucket `public = true` (Moderate — decide before Phase 06):** Direct `/object/public/review-images/...` URLs bypass Storage `SELECT` RLS. If unmoderated customer review photos must stay private until approved, switch the bucket to `public = false` and serve approved photos via signed URLs or a dedicated public bucket.
2. **Authenticated two-user cross-account test not yet executed:** There are currently `0` Auth users in the project. Multi-account customer-vs-customer and customer-vs-admin JWT tests belong in **Phase 05** (once auth flows exist) and **Phase 11** (Security & Testing).
3. **`FOR ALL` policies on 2 owner tables:** `notification_prefs_own` and `recently_viewed_own` are single owner-only policies (`user_id = (select auth.uid())`) with no overlap warning — acceptable as-is.
