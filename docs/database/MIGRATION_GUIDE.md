# Migration Guide & Reconciliation — Aesthetic Accessory

## 1. Local vs Remote Migration History Reconciliation

All **8 migrations** exist locally in `supabase/migrations/` and are **live-applied** on Supabase project `bvloasjlfxspghgzumjc` in the exact same order.

> **Important Timestamp Finding:** Because migrations were applied via Supabase MCP `apply_migration`, the remote `supabase_migrations.schema_migrations.version` timestamps are UTC execution timestamps (`20261224184624`–`20261224185020`), whereas the local files use sequential prefixes (`20261225000001`–`20261225000008`). **Do NOT blindly run `supabase db push` before reconciling migration history**, or the CLI will treat them as unapplied and attempt to re-create existing tables.

| # | Local File (`supabase/migrations/`) | Remote Version | Remote Name | Live Status |
| ---: | --- | --- | --- | :---: |
| 1 | `20261225000001_extensions_enums_helpers.sql` | `20261224184624` | `extensions_enums_helpers` | APPLIED |
| 2 | `20261225000002_users_and_roles.sql` | `20261224184702` | `users_and_roles` | APPLIED |
| 3 | `20261225000003_catalog_and_inventory.sql` | `20261224184720` | `catalog_and_inventory` | APPLIED |
| 4 | `20261225000004_shopping_marketing_delivery.sql` | `20261224184736` | `shopping_marketing_delivery` | APPLIED |
| 5 | `20261225000005_orders_and_payments.sql` | `20261224184802` | `orders_and_payments` | APPLIED |
| 6 | `20261225000006_engagement_and_content.sql` | `20261224184826` | `engagement_and_content` | APPLIED |
| 7 | `20261225000007_rls_and_storage.sql` | `20261224184905` | `rls_and_storage` | APPLIED |
| 8 | `20261225000008_harden_admin_rpcs.sql` | `20261224185020` | `harden_admin_rpcs` | APPLIED |

### Tooling Notes
- `supabase` CLI is **not installed** in the local environment.
- `supabase/config.toml` is **not present** (project was provisioned remotely).
- If you later adopt the Supabase CLI locally:
  1. Install CLI and run `supabase init` (without overwriting `supabase/migrations/` or `seed.sql`).
  2. Link with `supabase link --project-ref bvloasjlfxspghgzumjc`.
  3. Reconcile history by either renaming local filenames to match the remote UTC versions (`20261224184624_...`) or marking remote versions via `supabase migration repair --status applied <version>`. Never reset the remote database.

## 2. Forward-Only Migration Rules
1. Never edit already-applied migrations (`000001`–`000008`).
2. Create a new forward-only migration for every schema/RLS/storage change.
3. Run Supabase Security & Performance advisors (`get_advisors`) after every change.
4. Regenerate [src/types/database.types.ts](../../src/types/database.types.ts) after applying schema changes.

## 3. Running Seed Data Safely
`supabase/seed.sql` is idempotent (`ON CONFLICT ... DO NOTHING` / `WHERE NOT EXISTS`) and has already populated starter records on `bvloasjlfxspghgzumjc`. Never commit real merchant numbers or API secrets to `seed.sql`.

## 4. First Admin Account Provisioning (Phase 05)
After registering your admin account through Supabase Auth, promote it once via SQL Editor (`postgres` role):

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE email = 'your-admin-email@example.com'
ON CONFLICT (user_id, role) DO NOTHING;
```
