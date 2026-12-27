# Supabase Authentication Configuration Fix

**Project:** Aesthetic Accessory  
**Supabase Project ID:** `bvloasjlfxspghgzumjc` (`ap-south-1`, GoTrue `v2.200.0`)  
**Live Vercel Production URL:** `https://aesthetic-accessory.vercel.app/`  
**Branch:** `feature/authentication`  
**Date:** 2026-12-27

---

## 1. Root Cause

The error message shown on `/register` and `/login`:

> `"Authentication service is not configured yet. Please check environment settings."`

is thrown by `requireSupabase()` (`src/lib/supabase.ts`) → `mapAuthError()` (`src/services/auth.service.ts`) whenever the browser Supabase client evaluates to `null` because `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` was missing or invalid **at Vite build time**.

### Proven Local vs. Live Production Split

| Environment | `VITE_SUPABASE_URL` in JS Bundle | Publishable Key in JS Bundle | Secret Key Leak | `/auth/v1/` Request on Login | UI Result |
| --- | --- | --- | --- | --- | --- |
| **Local `.env.local` + `dist/` (`vite preview`)** | **Yes** (`79` JS files) | **Yes** | **No** | `OPTIONS` & `POST /auth/v1/token` | `Incorrect email or password. Please double-check and try again.` |
| **Live Vercel (`https://aesthetic-accessory.vercel.app/`)** | **No** (`77` JS chunks) | **No** | **No** | None (`[]`) | `Authentication service is not configured yet. Please check environment settings.` |

**Exact Root Cause:**  
The codebase and local `.env.local` are valid and connect cleanly to Supabase. The error occurs on the **live Vercel deployment** because Vite bakes `VITE_*` variables into the static JS bundle at **build time**, and the Vercel project (`https://aesthetic-accessory.vercel.app/`) was built **without** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) set in **Vercel → Settings → Environment Variables** (or was not redeployed after adding them).

---

## 2. Files Changed

| File | Change Summary |
| --- | --- |
| [`src/lib/env.ts`](../../src/lib/env.ts) | Minimal defensive hardening while keeping all exports identical: trims and strips accidental API subpaths (`/rest/v1`, `/auth/v1`, `/storage/v1`, `/graphql/v1`, `/realtime/v1`) and trailing slashes from `VITE_SUPABASE_URL`; enforces `https://` (or `http://localhost`); trims `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_ANON_KEY` individually before fallback; rejects accidental `sb_secret_` / `service_role` keys without logging values; emits a non-secret `console.error` in production builds if env vars are missing so deployment issues are immediately visible in DevTools. |
| [`.env.example`](../../.env.example) | Clarified that `VITE_SUPABASE_URL` must be the base project URL only (do **not** append `/rest/v1/`). No secrets added. |
| [`docs/authentication/SUPABASE_CONFIGURATION_FIX.md`](./SUPABASE_CONFIGURATION_FIX.md) | This investigation, proof, and step-by-step fix report. |

No duplicate Supabase clients exist — `createClient<Database>(...)` is called only once in [`src/lib/supabase.ts`](../../src/lib/supabase.ts).

---

## 3. Required Environment Variables (Names Only)

Never commit `.env` or `.env.local`, and never prefix server secrets with `VITE_`.

### Frontend (Safe for Browser Bundle — Required on Vercel & Local `.env.local`)

| Variable Name | Notes |
| --- | --- |
| `VITE_SUPABASE_URL` | Base Supabase project URL only (e.g. `https://<project-ref>.supabase.co`, **no** `/rest/v1/` suffix) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Preferred Supabase publishable key (`sb_publishable_...`). Takes precedence if set |
| `VITE_SUPABASE_ANON_KEY` | Fallback legacy anon key (accepted if `VITE_SUPABASE_PUBLISHABLE_KEY` is blank) |
| `VITE_SITE_URL` | `http://localhost:5173` locally; `https://aesthetic-accessory.vercel.app` in Vercel Production |
| `VITE_CURRENCY` | Optional (`BDT`) |
| `VITE_CURRENCY_SYMBOL` | Optional (`৳`) |

### Server-Side Only (NEVER prefix with `VITE_`)

- `SUPABASE_SERVICE_ROLE_KEY`
- `AI_GATEWAY_API_KEY` (or Vercel OIDC)
- `RESEND_API_KEY`, payment gateway secrets, SMS secrets

---

## 4. How to Fix Live Vercel Production (Manual Dashboard Step)

1. Open **Vercel Dashboard** → your project serving `https://aesthetic-accessory.vercel.app/` → **Settings** → **Environment Variables**.
2. Add the following variables (values copied from your local `.env.local` or **Supabase Dashboard → Project Settings → API**):
   - `VITE_SUPABASE_URL` = your base project URL (`https://bvloasjlfxspghgzumjc.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable key (`sb_publishable_...`) *(or set `VITE_SUPABASE_PUBLISHABLE_KEY` instead — either works)*
   - `VITE_SITE_URL` = `https://aesthetic-accessory.vercel.app`
3. Check the environments:
   - **Production:** select all three (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL=https://aesthetic-accessory.vercel.app`)
   - **Preview:** select `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (leave `VITE_SITE_URL` unset so it falls back to `window.location.origin` on preview URLs)
   - **Development:** select `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_SITE_URL=http://localhost:5173`
4. **Important — Redeploy!** Go to **Deployments** → latest deployment → `⋯` → **Redeploy** (leave *"Use existing Build Cache"* **unchecked** so Vite rebuilds with the new `VITE_*` variables).
5. After redeployment finishes, verify on `https://aesthetic-accessory.vercel.app/login`:
   - Submitting a fake email/password should show `"Incorrect email or password. Please double-check and try again."` — **not** `"Authentication service is not configured yet."`
   - DevTools → Console should have **no** `[Supabase] Client is not configured in this build` error.

---

## 5. Separate Email, OTP & Auth Settings Status

Do **not** confuse the Vercel environment variable error above with email/OTP delivery issues. They are completely separate layers:

### Verified Live via `GET /auth/v1/settings` (HTTP `200`)

- `disable_signup`: `false` (signups allowed)
- `external_email`: `true` (email provider enabled)
- `external_phone`: `false` (SMS/phone auth disabled)
- `mailer_autoconfirm`: `false` (email verification remains **ON**)
- `phone_autoconfirm`: `false`

### Separate Pending Email / SMTP Items (Not Verified End-to-End)

- **Built-in Email Rate Limit:** Supabase's default built-in mailer is capped at `2 emails/hour` project-wide, which triggers `429 over_email_send_rate_limit` during repeated signups/resends.
- **Custom SMTP (No Custom Domain Required):** Since no paid custom domain is configured, configure a free SMTP provider in **Supabase Dashboard → Authentication → Emails → SMTP Settings**:
  - **Gmail SMTP** (`smtp.gmail.com:465`, 2FA + Google App Password), or
  - **Brevo Free** (`smtp-relay.brevo.com:587`, free tier up to 300 emails/day).
- **Auth Hook Check:** Ensure no stale `Send Email` Auth Hook points to the unreachable `https://aestheticaccessory.com` domain.
- **Site URL & Redirect URLs:** Verify in **Supabase Dashboard → Authentication → URL Configuration**:
  - Site URL: `https://aesthetic-accessory.vercel.app`
  - Redirect URLs:
    - `https://aesthetic-accessory.vercel.app/auth/callback`
    - `https://aesthetic-accessory.vercel.app/reset-password`
    - `https://aesthetic-accessory.vercel.app/verify-otp`
    - `http://localhost:5173/auth/callback`
    - `http://localhost:5173/reset-password`
    - `http://localhost:5173/verify-otp`
- **Email Templates:** Confirm signup/recovery/OTP templates keep `{{ .ConfirmationURL }}` (for link flows) and `{{ .Token }}` (for 6-digit OTP verification).
- **Real Email Delivery:** Not tested in this session (no inbox/SMTP access and intentionally avoided spending the `2/hr` rate limit).

---

## 6. Verification & Real Test Results

### Static & Build Checks (Local)

- `npm.cmd run format:check` → **exit `0`** (all matched files formatted)
- `npm.cmd run typecheck` → **exit `0`**
- `npm.cmd run lint` → **exit `0`**
- `npm.cmd run build` → **exit `0`** (`691ms`, `2727` modules transformed)

### Env Guard Logic Check

- Strips `/rest/v1/` and `/auth/v1` subpaths & trailing slashes: **PASS**
- Blocks `sb_secret_` and JWT `service_role` keys: **PASS**
- Allows `sb_publishable_` and JWT `anon` keys: **PASS**

### Real Supabase API Connectivity Check (`.env.local`, No Secrets Printed)

- `GET /auth/v1/health` → **HTTP `200`** (`GoTrue v2.200.0`)
- `GET /auth/v1/settings` → **HTTP `200`**
- `GET /rest/v1/storefront_products?select=id&limit=1` → **HTTP `200`**
- `@supabase/supabase-js` `auth.getSession()` → `ok=true`, `hasSession=false`, `error=none`
- `@supabase/supabase-js` `auth.signInWithPassword('connectivity-check@aesthetic-test.invalid', ...)` → `status=400`, `message="Invalid login credentials"` (confirms real Auth API round-trip without creating users or consuming email quota)
- `from('storefront_products').select('id').limit(1)` → `ok=true`, `rows=0`, `error=none`

### Headless Chromium Browser Checks

- **Local `vite preview` (`http://127.0.0.1:4199`):**
  - `/register` loaded: `true`, config error on load: `false`
  - `/login` submitted invalid test creds → triggered `OPTIONS` & `POST /auth/v1/token`
  - Alert shown: `Incorrect email or password. Please double-check and try again.`
  - Console errors: `[]`, Page errors: `[]`
- **Live Vercel Production (`https://aesthetic-accessory.vercel.app`):**
  - `/register` loaded: `true`, config error on load: `false`
  - `/login` submitted invalid test creds → **no** `/auth/v1/` requests sent
  - Alert shown: `Authentication service is not configured yet. Please check environment settings.`
  - Confirmed root cause: `77` live JS chunks contain **neither** `bvloasjlfxspghgzumjc.supabase.co` **nor** any `sb_publishable_...` key.

### Tooling Disclosures

- Supabase MCP tools, Vercel MCP tools, Vercel CLI, Supabase CLI, and `psql` are **not** connected/installed in this session, so Vercel Environment Variables and Supabase Dashboard settings could not be modified automatically.

---

## 7. Remaining Manual Steps

1. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`), and `VITE_SITE_URL` in **Vercel → Settings → Environment Variables** and **Redeploy** without build cache.
2. Verify `https://aesthetic-accessory.vercel.app/login` returns `"Incorrect email or password..."` on invalid credentials (no config error).
3. Configure free SMTP (Gmail SMTP or Brevo Free) in **Supabase Dashboard → Authentication → Emails → SMTP Settings** and confirm URL Configuration + email templates (`{{ .ConfirmationURL }}` / `{{ .Token }}`).
4. Run pending forward-only migration `supabase/migrations/20261225000014_auth_security_and_account_lifecycle.sql` in **Supabase SQL Editor** if not yet applied.
5. Perform one real end-to-end signup → email/OTP verification → login → password reset test in a real inbox.
