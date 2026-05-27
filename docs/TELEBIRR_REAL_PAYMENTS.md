# Real Telebirr payments (your account)

## Important

Your Telebirr number (**0987269592** / **+251987269592**) is used to **identify you** in the app.  
**Real money** only moves when:

1. You register as a **merchant** on [Ethio Telecom Developer Portal](https://developerportal.ethiotelebirr.et)
2. You add Fabric credentials to `apps/backend/.env`
3. You set `TELEBIRR_MOCK=false`
4. You complete payment in the **Telebirr app** (checkout URL) — we never store your Telebirr PIN

Automatic wallet debit without your approval is **not** supported by Telebirr for personal accounts; use checkout or approved mandate APIs.

## Link your number in the app

```http
PUT /api/v1/telebirr/link-account
Authorization: Bearer <token>
{ "phone": "0987269592" }
```

Or use **Settings** in the web UI.

## Mock mode (current default)

- Simulates payments tagged with your linked phone
- **No real charge** on 0987269592

## Enable real checkout

Add to `apps/backend/.env`:

```env
TELEBIRR_MOCK=false
TELEBIRR_MODE=sandbox
TELEBIRR_FABRIC_APP_ID=...
TELEBIRR_FABRIC_APP_SECRET=...
TELEBIRR_MERCHANT_APP_ID=...
TELEBIRR_MERCHANT_CODE=...
TELEBIRR_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
TELEBIRR_NOTIFY_URL=https://your-domain.com/api/v1/telebirr/webhook
TELEBIRR_REDIRECT_URL=https://your-domain.com/dashboard
```

Then:

```http
POST /api/v1/payments/checkout
{ "billId": "<uuid>" }
```

Response includes `checkoutUrl` — open on your phone and pay with Telebirr.
