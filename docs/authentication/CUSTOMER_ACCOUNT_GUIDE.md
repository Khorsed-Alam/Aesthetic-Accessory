# Customer Account Guide — Aesthetic Accessory

## 1. Account Routes
| Route | Feature | Access |
| --- | --- | --- |
| `/login` | Sign in with email & password | Guest only |
| `/register` | Create customer account | Guest only |
| `/forgot-password` | Request password recovery link | Guest only |
| `/verify-email` | Confirmation instructions & resend (60s cooldown) | Public |
| `/auth/callback` | Email verification PKCE/hash callback | Public |
| `/reset-password` | Set new password inside recovery session | Valid recovery session |
| `/account` | Welcome banner, live KPI summary, recent orders, profile/address cards | Signed in |
| `/account/profile` | Edit name/phone/DOB; upload/replace/remove avatar (`avatars` bucket, max 2 MB) | Signed in |
| `/account/addresses` | Bangladesh Division → District address book CRUD & default flag | Signed in |
| `/account/orders` | Real order history (status filters + empty state) | Signed in |
| `/account/settings` | Verification badge, Change Password, `notification_preferences`, Logout | Signed in |

## 2. Managing Avatars & Addresses
- **Avatars:** JPG, PNG, or WebP up to 2 MB. Uploaded under `avatars/{user_id}/avatar-{timestamp}.{ext}`. Replacing or removing cleans up the prior user-owned object. Changes reflect immediately in both the Account sidebar and the Header dropdown.
- **Addresses:** Supports all 8 Bangladesh divisions and major districts, plus City/Upazila, Area/Thana, Detailed Address, Postal Code (4 digits), label (`home`/`office`/`other`), and `is_default`. Database trigger `trg_addresses_single_default` automatically ensures only one default address stays active per account.
- **Orders & Checkout:** Checkout and order placement activate in Phase 08; until then `/account/orders` truthfully displays the empty state.
