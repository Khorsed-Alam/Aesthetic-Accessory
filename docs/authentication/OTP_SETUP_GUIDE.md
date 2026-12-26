# OTP Setup Guide — Aesthetic Accessory

## 1. Email OTP (Implemented via Supabase Auth)
The frontend (`/login` Email OTP tab and `/verify-otp`) uses:
- `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })` (prevents accidental duplicate users)
- `supabase.auth.verifyOtp({ email, token, type: 'email' })`

### Required Supabase Dashboard Configuration
1. **Authentication → Emails → Templates → Magic Link** (and **Confirm signup** if used for OTP):
   - Include **`{{ .Token }}`** in the email body so users receive the **6-digit numeric code** directly.
   - Keep **`{{ .ConfirmationURL }}`** if you also want clickable verification links.
2. **Authentication → Sign In / Providers → Email:**
   - **Confirm email:** ON (production).
   - **Email OTP length:** `6` digits (matches `OtpInput`).
   - **Email OTP expiration:** default `3600s` (1 hour), or lower to `600s` (10 min) for tighter security.
3. **Authentication → Hooks → Send Email:** Keep **DISABLED** unless you explicitly run a live verified webhook endpoint.
4. **SMTP & Rate Limits:** Default Supabase email allows only `2 emails/hour`. Configure Custom SMTP (Gmail App Password or Brevo Free without a domain, or Resend with a verified domain) to lift the limit.

## 2. Phone OTP (+880 Bangladesh) — Evaluation & Status
**Status:** Prepared in UI with an honest pending/disabled notice. **No fake OTPs or temporary SMS services are used.**

| Provider | Bangladesh (+880) | Free Tier | Notes |
| --- | --- | --- | --- |
| **Supabase Phone Auth + Twilio Verify** | Supported | Paid per SMS/verification (limited trial credit) | Best native Supabase integration; requires Twilio account + KYC/sender ID rules |
| **Firebase Phone Auth** | Supported | ~10 SMS/day free tier on Spark/Blaze limits (varies by region) | Requires separate Firebase Auth integration & token bridge |
| **Local BD SMS Gateways** (SSL Wireless, Greenweb, BulkSMSBD) | Best local deliverability | Paid (BDT per SMS) | Needs custom Supabase **Send SMS Auth Hook** + BTRC masking/non-masking setup |

### Activation Steps (When Ready)
1. Provision a legitimate provider (e.g., Twilio Verify or local BD gateway).
2. Configure **Supabase → Authentication → Sign In / Providers → Phone** (or **Send SMS Hook**).
3. Update `SecurityPage.tsx` and `LoginPage.tsx` to invoke `signInWithOtp({ phone })` / `verifyOtp({ phone, token, type: 'sms' })`.
4. Only update `profiles.phone_verified_at` server-side after provider verification succeeds (locked by `trg_profiles_protect_columns`).
