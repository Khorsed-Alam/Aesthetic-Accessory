# Gateway Sandbox Setup Guide — Aesthetic Accessory

This project implements real sandbox integrations for **SSLCOMMERZ**, **bKash Tokenized Checkout**, **Nagad Checkout**, and **aamarPay** via Supabase Edge Functions.

> **Security Notice:** Never commit merchant passwords, API secrets, RSA private keys, or `service_role` keys to Git or `.env.local` (`VITE_*` variables are public in the browser). Configure all payment secrets exclusively in **Supabase Dashboard → Project Settings → Edge Functions → Secrets** (or `supabase secrets set`).

---

## 1. Common Edge Function Secrets

| Secret Name | Required | Description |
| --- | --- | --- |
| `SITE_URL` | Yes | Canonical frontend URL (e.g. `https://aestheticaccessory.com` in production, `http://localhost:5173` for local testing) |
| `PAYMENT_WEBHOOK_SECRET` | Optional (Recommended for IPN) | Shared secret compared timing-safely against `x-webhook-secret` on custom IPN tests |

## 2. SSLCOMMERZ (Sandbox)
- **Official Sandbox Endpoints:**
  - Session Init: `https://sandbox.sslcommerz.com/gwprocess/v4/api.php`
  - Validation API: `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`
- **Portal:** Register a free sandbox store at SSLCOMMERZ Developer Sandbox.
- **Required Edge Function Secrets:**
  - `SSLCOMMERZ_STORE_ID`
  - `SSLCOMMERZ_STORE_PASSWORD`
  - `SSLCOMMERZ_IS_LIVE=false`
- **IPN / Return URL (already auto-constructed by `create-payment`):**
  - `https://bvloasjlfxspghgzumjc.supabase.co/functions/v1/payment-webhook?gateway=sslcommerz&mode=ipn`
  - `https://bvloasjlfxspghgzumjc.supabase.co/functions/v1/payment-webhook?gateway=sslcommerz&mode=return&outcome=success|fail|cancelled`

## 3. bKash Tokenized Checkout (Sandbox)
- **Official Sandbox Base URL:** `https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout`
  - Grant Token: `/token/grant`
  - Create Payment: `/create`
  - Execute Payment: `/execute`
  - Query Payment: `/payment/query`
- **Required Edge Function Secrets:**
  - `BKASH_APP_KEY`
  - `BKASH_APP_SECRET`
  - `BKASH_USERNAME`
  - `BKASH_PASSWORD`
  - `BKASH_BASE_URL` (optional; defaults to sandbox URL above)
- **Official bKash Sandbox Test Credentials (from bKash docs):**
  - Success wallets: `01770618575`, `01929918378`, `01770618576`
  - OTP: `123456` · PIN: `12121`
  - Failure wallets: `01823074817` (insufficient balance), `01823074818` (debit block)

## 4. Nagad Checkout (Sandbox)
- **Official Sandbox Base URL:** `https://sandboxapi.nagad.com.bd/remote-payment-gateway-1.0/api/dfs/check-out`
  - Initialize: `/initialize/{merchantId}/{orderId}`
  - Complete: `/complete/{paymentRefId}`
  - Verify: `/verify/payment/{paymentRefId}`
- **Crypto:** RSA-2048 PKCS#1 + SHA256withRSA via `node:crypto`, timestamp formatted in `Asia/Dhaka` (`yyyyMMddHHmmss`).
- **Required Edge Function Secrets:**
  - `NAGAD_MERCHANT_ID`
  - `NAGAD_PUBLIC_KEY` (PEM or base64-wrapped Nagad gateway public key)
  - `NAGAD_PRIVATE_KEY` (PEM or base64-wrapped merchant RSA private key)
  - `NAGAD_BASE_URL` (optional; defaults to sandbox URL above)

## 5. aamarPay (Sandbox)
- **Official Sandbox Endpoints:**
  - Session Init: `https://sandbox.aamarpay.com/jsonpost.php`
  - Verification API: `https://sandbox.aamarpay.com/api/v1/trxcheck/request.php`
- **Required Edge Function Secrets:**
  - `AAMARPAY_STORE_ID` *(official docs provide `aamarpaytest` for sandbox — do not hardcode in source)*
  - `AAMARPAY_SIGNATURE_KEY` *(official docs provide a public sandbox signature key — pass via secret only)*
  - `AAMARPAY_IS_LIVE=false`

## 6. Setting Secrets via Supabase CLI
```powershell
supabase secrets set --project-ref bvloasjlfxspghgzumjc `
  SITE_URL=https://aestheticaccessory.com `
  SSLCOMMERZ_STORE_ID=<your-sandbox-store-id> `
  SSLCOMMERZ_STORE_PASSWORD=<your-sandbox-store-password> `
  SSLCOMMERZ_IS_LIVE=false
```
Repeat for `BKASH_*`, `NAGAD_*`, `AAMARPAY_*`, and `PAYMENT_WEBHOOK_SECRET` when merchant sandbox credentials are obtained.

## 7. Going Live Checklist (Future Phase)
1. Replace sandbox credentials with approved live merchant credentials.
2. Set `SSLCOMMERZ_IS_LIVE=true`, `AAMARPAY_IS_LIVE=true`, and live `BKASH_BASE_URL` / `NAGAD_BASE_URL`.
3. Confirm `SITE_URL` matches the live HTTPS domain (`https://aestheticaccessory.com` configured on Vercel + Cloudflare DNS).
4. Run real low-value BDT transaction tests for each enabled gateway, verify IPN logs and refunds in `/admin/payments`.
