# Telebirr Bill Pay — System Architecture

## Overview

Monorepo platform for automated recurring bill payments via Telebirr (Ethiopia). Users define bills, enable auto-pay, and the system executes payments on due dates, captures receipts, and notifies users.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Client Layer                                     │
│  Next.js 15 (Web) — responsive, PWA-ready, dark/light mode              │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS / REST + JWT
┌───────────────────────────────▼─────────────────────────────────────────┐
│                    API Gateway (NestJS)                                  │
│  Auth │ Bills │ Payments │ Receipts │ Notifications │ Admin │ Wallet    │
│  Rate limiting │ Validation │ Swagger │ Audit logs                       │
└───────┬─────────────────┬──────────────────┬────────────────────────────┘
        │                 │                  │
        ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────────┐
│ PostgreSQL   │  │ Redis        │  │ External Services                 │
│ (Prisma)     │  │ BullMQ queues│  │ Telebirr API │ S3/Cloudinary      │
│              │  │ cache        │  │ SMS │ Email │ Push │ Telegram       │
└──────────────┘  └──────────────┘  └──────────────────────────────────┘
        ▲
        │ Cron / Workers
┌───────┴──────────────────────────────────────────────────────────────────┐
│  Scheduler Service (hourly) → Payment Queue → Telebirr → Receipt       │
│  Retry worker │ Balance check │ Duplicate-payment guard                 │
└────────────────────────────────────────────────────────────────────────┘
```

## Monorepo Layout

| Path | Purpose |
|------|---------|
| `apps/frontend` | Next.js 15 UI |
| `apps/backend` | NestJS REST API + workers |
| `packages/types` | Shared TypeScript types |
| `packages/utils` | Shared helpers (dates, currency) |
| `packages/ui` | Shared UI primitives (optional) |

## Core Flows

### Auto-payment

1. **Scheduler** (`PaymentSchedulerService`) runs hourly via `@nestjs/schedule`.
2. Queries bills where `autoPayEnabled`, `paused = false`, and `nextDueDate <= today`.
3. Enqueues `process-payment` jobs on BullMQ.
4. **Worker** checks Telebirr wallet balance vs `amount + minBalanceThreshold`.
5. Calls `TelebirrService.executePayment()` with idempotency key.
6. On success: create `Transaction`, generate receipt (PDF + optional screenshot), upload to S3, create `Notification`, update bill `nextDueDate`.
7. On failure: retry up to 3 times with exponential backoff; log to `system_logs`.

### Authentication

- Register → email verification token → verify email.
- Phone OTP via SMS provider (configurable).
- Login → access JWT (15m) + refresh token (7d).
- Password reset via time-limited token.

### Security

- bcrypt passwords, JWT in httpOnly cookies (frontend) or Authorization header.
- Helmet, CORS, rate limiting, class-validator on all DTOs.
- Telebirr webhook HMAC validation.
- Idempotency keys on payments to prevent duplicates.

## Database Entities

See `apps/backend/prisma/schema.prisma` for full schema:

- `User`, `Bill`, `Transaction`, `Receipt`, `Notification`
- `WalletLog`, `SystemLog`, `RefreshToken`, `OtpCode`, `PaymentQueue`

## Deployment

- **Docker Compose**: PostgreSQL, Redis, backend, frontend.
- **Production**: separate containers or K8s; managed Postgres/Redis; S3 for receipts.
- Env vars documented in `.env.example` and `README.md`.

## API Versioning

Base path: `/api/v1`. Swagger at `/api/docs`.
