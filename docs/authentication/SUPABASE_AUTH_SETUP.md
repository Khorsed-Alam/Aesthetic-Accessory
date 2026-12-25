# Supabase Auth, Cloudflare DNS & Resend SMTP Setup — Aesthetic Accessory

**Stack (Zero Hostinger):**
- **Domain Registration:** Cloudflare Registrar (`.com` at-cost, since `aestheticaccessory.com` is currently unregistered per Verisign RDAP `404`)
- **DNS Management:** Cloudflare DNS (`Free` — `$0/mo`)
- **Frontend Hosting:** Vercel **Pro** (`$20/mo`, commercial-compliant) **or** Cloudflare Pages (`Free` — `$0/mo`, commercial-compliant alternative)
- **Backend & Auth:** Supabase (`bvloasjlfxspghgzumjc`, `ap-south-1`, GoTrue `v2.200.0`)
- **Transactional Email / SMTP:** Resend (`smtp.resend.com:465`, sender `no-reply@send.aestheticaccessory.com`)

> **Live Evidence Snapshot (2026-12-25):**
> - **Domain Registration (`Verisign RDAP`):** `https://rdap.verisign.com/com/v1/domain/aestheticaccessory.com` returned HTTP **`404 Not Found`** (not registered in the `.com` zone).
> - **DNS (`8.8.8.8` / `1.1.1.1`):** `NXDOMAIN` for `aestheticaccessory.com`, `www`, `send`, and `_dmarc`.
> - **Git Repo:** `origin` = `https://github.com/Khorsed-Alam/Aesthetic-Accessory.git` (`main`); Phases 01–05 files are currently untracked/uncommitted locally and must be committed & pushed (never `.env.local`) before deploying.
> - **Supabase Auth Logs:** `auth.users` = `0`; `GOTRUE_RATE_LIMIT_EMAIL_SENT` = `2` (built-in default cap); no Resend SMTP/email-send events yet.

---

## 1. Domain Registration & Cloudflare DNS (No Hostinger)
> **Important:** Cloudflare **DNS** does **not** register a domain — domain registration and DNS hosting are separate services.
- Since `aestheticaccessory.com` returned RDAP **`404`**, register it directly with **Cloudflare Registrar** (wholesale cost, zero markup, automatic Cloudflare DNS — ~`$10.00–$10.18/year` for `.com`) **or** any ICANN registrar you prefer and then point its nameservers to Cloudflare.
- *(If you already purchased it elsewhere under a different spelling or pending order, keep your existing registrar — you do **not** need to transfer it — simply import existing DNS records into Cloudflare, replace nameservers with the exact two nameservers Cloudflare assigns, and wait until Cloudflare status = **Active**.)*

## 2. Vercel Deployment & Environment Variables
- `vercel.json` is configured for Vite (`dist/`), SPA client-side routing (`/(.*) → /index.html`), and baseline security headers.
- Commit and push your repository to GitHub (`origin/main`), confirm `.env.local` is ignored by `.gitignore`, then import `Khorsed-Alam/Aesthetic-Accessory` into Vercel.
- **Domains:** Add `aestheticaccessory.com` and `www.aestheticaccessory.com` in Vercel, copy the **exact** `A`/`CNAME` records Vercel displays into **Cloudflare DNS** (never invent records; set Vercel-pointed records to **DNS only** during initial SSL verification if Vercel instructs it). Wait for HTTPS certificate issuance and set primary domain redirect (`www → apex` or `apex → www`).
- **Environment Variables** *(Production / Preview / Development)*:
  - `VITE_SUPABASE_URL` — project URL (public)
  - `VITE_SUPABASE_ANON_KEY` — publishable/anon key (public; legacy `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_PUBLISHABLE_KEY` both accepted by `src/lib/env.ts`)
  - `VITE_SITE_URL` — `https://aestheticaccessory.com` for **Production**; leave unset on **Preview** (so `src/lib/env.ts` falls back to `window.location.origin`), and `http://localhost:5173` for **Development**.
  - **NEVER** add `service_role` keys or Resend SMTP passwords to `VITE_*` variables.

## 3. Resend Custom SMTP (`send.aestheticaccessory.com`)
1. In **Resend Dashboard → Domains**, add **`send.aestheticaccessory.com`**.
2. Copy the **exact** SPF, DKIM, and return-path DNS records provided by Resend into **Cloudflare DNS** (**DNS only / grey cloud** for all email records!). Preserve any existing MX/TXT records.
3. Add **one** DMARC TXT record on `_dmarc` (verify no duplicate `_dmarc` record exists first). Example starter policy: `v=DMARC1; p=none; rua=mailto:dmarc@aestheticaccessory.com` *(use a mailbox you monitor)*.
4. Wait until Resend shows `send.aestheticaccessory.com` as **Verified**.
5. Create a sending-only **Resend API key** (never commit it or store it in frontend env vars).
6. In **Supabase Dashboard → Project Settings → Authentication → SMTP Settings**, enable **Custom SMTP**:
   - **Host:** `smtp.resend.com`
   - **Port:** `465`
   - **Username:** `resend`
   - **Password:** `<Resend API key>`
   - **Sender Name:** `Aesthetic Accessory`
   - **Sender Email:** `no-reply@send.aestheticaccessory.com`
7. Raise Supabase email rate limits above the built-in `2/hour` cap as appropriate for Resend's limits (`100/day`, `3,000/month` on Free).

## 4. Supabase Authentication URL & Security Settings (`bvloasjlfxspghgzumjc`)
- **Site URL:** `https://aestheticaccessory.com`
- **Additional Redirect URLs:**
  - `https://aestheticaccessory.com/auth/callback`
  - `https://aestheticaccessory.com/reset-password`
  - `https://www.aestheticaccessory.com/auth/callback`
  - `https://www.aestheticaccessory.com/reset-password`
  - `http://localhost:5173/auth/callback` *(matches Vite's `port: 5173` and `.env.local`)*
  - `http://localhost:5173/reset-password`
  - Actual Vercel Preview URLs (`https://<preview>.vercel.app/auth/callback` and `/reset-password`)
- **Confirm Email:** ON
- **Minimum Password Length:** `8`
- **Email Templates:** Verify both **Confirm signup** and **Reset password** preserve `{{ .ConfirmationURL }}` (no hardcoded URLs).
- **Auth Hooks → Send Email:** Keep **DISABLED** when using built-in email or Resend **Custom SMTP**. Enabling the `Send Email` hook pointing to an unreachable domain (e.g., `https://aestheticaccessory.com` before DNS is live) causes every signup to fail with `422 hook_timeout_after_retry`.

## 5. End-to-End Verification Checklist (Run Once Live)
- Production URL + HTTPS loads cleanly; direct refresh on `/products`, `/login`, `/auth/callback`, `/reset-password`, `/account` returns HTTP `200` (not `404`).
- **Signup:** Real inbox receives email from `no-reply@send.aestheticaccessory.com` (`SPF/DKIM/DMARC = PASS`), clicking link confirms email on `/auth/callback`, `auth.users.email_confirmed_at` is populated.
- **Expired/Reused Link:** Rejected cleanly; unconfirmed user redirected by `ProtectedRoute` to `/verify-email`; resend confirmation works.
- **Password Recovery:** Real email arrives, `/reset-password` updates password (min 8 chars), sign out, **old password fails**, **new password logs in**.
- **Logs:** Zero SMTP/bounce/redirect errors in Supabase `auth_logs` and Resend Email Logs; zero leaked tokens.
