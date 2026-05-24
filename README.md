# BillPay ET — Automatic Telebirr Bill Payments

Production-ready monorepo for automating recurring Ethiopian utility bills via **Telebirr**. Users add bills, enable auto-pay, and the system pays on due dates, captures PDF receipts, and sends SMS/email notifications.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React, TypeScript, Tailwind, Recharts, Framer Motion |
| Backend | NestJS, Prisma, PostgreSQL, BullMQ, Redis |
| Payments | Telebirr API (mock mode for development) |
| Storage | Cloudinary (receipt PDFs) |

## Project structure

```
apps/
  frontend/     # Next.js web app
  backend/      # NestJS API + workers
packages/
  types/        # Shared enums & types
  utils/        # Date/currency helpers
docs/
  ARCHITECTURE.md
```

## Quick start (local)

### Prerequisites

- Node.js 20+
- PostgreSQL 16
- Redis 7

### 1. Install dependencies

```bash
npm install
```

If install fails on Windows (OneDrive path, network timeouts), install workspaces separately:

```bash
npm install -w @telebirr/types -w @telebirr/utils
npm install -w @telebirr/backend
npm install -w @telebirr/frontend
```

> **Tip:** For fewer issues, clone the project outside OneDrive (e.g. `C:\dev\AI-Bill`).

### 2. Configure environment

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
```

Edit `apps/backend/.env` — set `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`.

### 3. Start infrastructure

```bash
docker compose up postgres redis -d
```

Postgres is mapped to **port 5433** (avoids conflict with a local PostgreSQL on 5432).

### 4. Database

```bash
npm run db:push
npm run db:seed -w @telebirr/backend
```

### 5. Smoke test (optional)

With API and web running:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1
```

### 6. Run dev servers

```bash
# Terminal 1 — API (port 4000)
npm run dev -w @telebirr/backend

# Terminal 2 — Web (port 3000)
npm run dev -w @telebirr/frontend
```

- **Web:** http://localhost:3000  
- **API:** http://localhost:4000/api/v1  
- **Swagger:** http://localhost:4000/api/docs  

### Demo accounts (after seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@telebirr-bills.et | Admin123! |
| User | demo@telebirr-bills.et | User123! |

## Docker

```bash
docker compose up --build
```

Starts PostgreSQL, Redis, backend, and frontend.

## Key features

- JWT auth with refresh tokens, email verification, phone OTP
- Bill CRUD with categories, frequencies, auto-pay toggle
- Hourly scheduler + BullMQ payment queue with retries
- Telebirr integration (mock by default; set `TELEBIRR_MOCK=false` for live API)
- PDF receipt generation and cloud upload
- SMS, email, in-app, optional Telegram notifications
- Admin panel: users, transactions, analytics, system logs
- Reports: monthly spending, category breakdown, yearly summary

## Telebirr production setup

1. Obtain merchant credentials from Telebirr.
2. Set in `apps/backend/.env`:
   - `TELEBIRR_MOCK=false`
   - `TELEBIRR_APP_ID`, `TELEBIRR_APP_KEY`, `TELEBIRR_SHORT_CODE`
   - `TELEBIRR_WEBHOOK_SECRET`
3. Register webhook URL: `https://your-api.com/api/v1/telebirr/webhook`

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Login |
| GET | `/bills` | List bills |
| POST | `/bills` | Create bill |
| GET | `/bills/dashboard-stats` | Dashboard metrics |
| POST | `/payments/pay` | Manual payment |
| GET | `/payments/history` | Transaction history |
| GET | `/receipts` | List receipts |
| GET | `/wallet/balance` | Telebirr balance |
| GET | `/reports/monthly` | Spending chart data |
| GET | `/admin/*` | Admin (ADMIN role) |

## Deployment

1. Provision PostgreSQL, Redis, and container hosting (Railway, Render, AWS ECS, etc.).
2. Set all env vars from `.env.example`.
3. Run `prisma migrate deploy` on deploy.
4. Point frontend `NEXT_PUBLIC_API_URL` to production API.
5. Enable HTTPS and rotate JWT secrets.

## Testing

```bash
npm run test -w @telebirr/backend
```

## Security notes

- Never commit `.env` files.
- Use strong `JWT_SECRET` in production.
- Validate Telebirr webhook signatures.
- Idempotency keys prevent duplicate auto-payments.

## License

MIT
