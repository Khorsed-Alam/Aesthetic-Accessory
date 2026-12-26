# Supabase Auth & Free Vercel Deployment Setup — Aesthetic Accessory

**Live Free Stack (`৳0` — No Custom Domain Required):**
- **Frontend Hosting & URL:** Vercel (`https://aesthetic-accessory.vercel.app`)
- **Backend, DB, Auth & Storage:** Supabase (`bvloasjlfxspghgzumjc`, `ap-south-1`, GoTrue `v2.200.0`)
- **Transactional Email / SMTP (no domain needed):** Gmail SMTP (`smtp.gmail.com:465` with 2FA App Password) **or** Brevo Free (`300 emails/day`). *(Resend requires a verified custom domain to send to arbitrary customer inboxes.)*

> **Active Production URL:** `https://aesthetic-accessory.vercel.app`  
> *(Note: the previously planned `aestheticaccessory.com` domain was unregistered per Verisign RDAP `404` and is not used.)*

---

## 1. Vercel Deployment & Environment Variables
- `vercel.json` is configured for Vite (`dist/`), SPA client-side routing (`/((?!api/).*) → /index.html`), serverless AI route (`/api/chat`), and baseline security headers.
- **Environment Variables** *(Production / Preview / Development)*:
  - `VITE_SUPABASE_URL` — `https://bvloasjlfxspghgzumjc.supabase.co` *(no trailing `/rest/v1/`)*
  - `VITE_SUPABASE_ANON_KEY` — publishable/anon key (public; legacy `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_PUBLISHABLE_KEY` both accepted by `src/lib/env.ts`)
  - `VITE_CURRENCY` — `BDT`
  - `VITE_CURRENCY_SYMBOL` — `৳`
  - `VITE_SITE_URL` — leave unset on Vercel (so `src/lib/env.ts` falls back automatically to `window.location.origin`), or set `https://aesthetic-accessory.vercel.app` for **Production** and `http://localhost:5173` for **Development**.
  - `AI_GATEWAY_API_KEY` — server-only secret for `/api/chat` (or rely on automatic Vercel OIDC; **NEVER** prefix with `VITE_`).
  - **NEVER** add `service_role` keys or SMTP passwords to `VITE_*` variables.

## 2. Custom SMTP Setup (No Custom Domain Required)
1. Use either **Gmail SMTP** (`smtp.gmail.com`, port `465`, full Gmail address as Username, 16-character Google App Password as Password, same Gmail as Sender Email) **or** **Brevo Free** (single-sender verification).
2. In **Supabase Dashboard → Authentication → Emails → SMTP Settings**, enable **Custom SMTP** and save.
3. Raise **Authentication → Rate Limits → Rate limit for sending emails** above the built-in `2/hour` cap (staying within your chosen provider's daily quota).

## 3. Supabase Authentication URL & Security Settings (`bvloasjlfxspghgzumjc`)
- **Site URL:** `https://aesthetic-accessory.vercel.app`
- **Additional Redirect URLs:**
  - `https://aesthetic-accessory.vercel.app/auth/callback`
  - `https://aesthetic-accessory.vercel.app/reset-password`
  - `https://aesthetic-accessory.vercel.app/verify-otp`
  - `http://localhost:5173/auth/callback` *(matches Vite's `port: 5173` and `.env.local`)*
  - `http://localhost:5173/reset-password`
  - `http://localhost:5173/verify-otp`
  - Any Vercel Preview URLs (`https://*.vercel.app/auth/callback` if needed)
- **Confirm Email:** ON
- **Minimum Password Length:** `8`
- **Email Templates:** Preserve `{{ .ConfirmationURL }}` for clickable links and add `{{ .Token }}` to **Magic Link / Confirm Signup** for 6-digit Email OTP verification.
- **Auth Hooks → Send Email:** Keep **DISABLED** when using built-in email or Custom SMTP. Enabling it with an unreachable webhook causes every signup to fail with `422 hook_timeout_after_retry`.

## 4. End-to-End Verification Checklist
- `https://aesthetic-accessory.vercel.app` loads over HTTPS; direct refresh on `/products`, `/login`, `/verify-otp`, `/auth/callback`, `/reset-password`, `/account` returns HTTP `200`.
- **Signup & Email OTP:** Real inbox receives email, `/auth/callback` or `/verify-otp` verifies cleanly, `auth.users.email_confirmed_at` is populated.
- **Password Recovery:** Real email arrives, `/reset-password` updates password, old password fails, new password logs in.
- **Logs:** Zero SMTP/hook/redirect errors in Supabase `auth_logs`.
