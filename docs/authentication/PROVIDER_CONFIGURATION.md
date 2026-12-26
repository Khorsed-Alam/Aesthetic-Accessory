# Provider Configuration — Aesthetic Accessory

## 1. Required Environment Variables (Names Only — Never Commit Values)

### Public Frontend (`VITE_*` — safe for browser bundle)
- `VITE_SUPABASE_URL` — Supabase project URL (`https://bvloasjlfxspghgzumjc.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) — public anon/publishable key
- `VITE_SITE_URL` — optional on Vercel (falls back to `window.location.origin`); `http://localhost:5173` locally
- `VITE_CURRENCY` — `BDT`
- `VITE_CURRENCY_SYMBOL` — `৳`

### Server-Only (NEVER prefix with `VITE_`)
- `SUPABASE_SERVICE_ROLE_KEY` — Edge Functions only
- `AI_GATEWAY_API_KEY` — Vercel Function `api/chat.ts` (or use automatic `VERCEL_OIDC_TOKEN`)

## 2. Email / SMTP Provider Comparison

| Provider | Custom Domain Required? | Free Tier | Best For |
| --- | --- | --- | --- |
| **Supabase Built-in SMTP** | No | `2 emails/hour` (project-wide) | Minimal dev smoke checks only |
| **Gmail SMTP** (dedicated account + 2FA App Password) | No | ~`500 emails/day` | Zero-cost (`৳0`) testing / early store without a domain |
| **Brevo Free SMTP** | Optional (single-sender verification supported) | `300 emails/day` | Free transactional email before buying a domain |
| **Resend SMTP** | **Yes** (for sending to arbitrary customer inboxes) | `100/day`, `3,000/month` | Production once a custom domain is verified |

### Critical Supabase Dashboard Checklist
- **Authentication → Hooks → Send Email:** Keep **DISABLED** unless running a live, reachable webhook endpoint.
- **Authentication → Emails → Templates:** Keep `{{ .ConfirmationURL }}` for links and add `{{ .Token }}` for 6-digit Email OTP.
- **Authentication → URL Configuration:** Add `http://localhost:5173/auth/callback`, `http://localhost:5173/reset-password`, `http://localhost:5173/verify-otp`, and `https://aesthetic-accessory.vercel.app/auth/callback`, `https://aesthetic-accessory.vercel.app/reset-password`, `https://aesthetic-accessory.vercel.app/verify-otp`.
- **Authentication → Rate Limits:** Raise email send rate limit above `2/hour` only after enabling Custom SMTP.

## 3. SMS / Phone OTP Provider Comparison (+880 Bangladesh)
Phone OTP is currently **disabled with an honest UI notice** until a paid provider is chosen and funded:
- **Twilio Verify** (native Supabase Phone Auth option; paid per verification)
- **Firebase Phone Auth** (small daily free quota; requires separate token bridge)
- **Local BD SMS Gateways** (SSL Wireless / Greenweb / BulkSMSBD via custom Send SMS Hook; paid per SMS in BDT)
