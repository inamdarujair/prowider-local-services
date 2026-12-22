# Prowider

**Prowider** is a full-stack local services marketplace and lead distribution SaaS platform built with **Next.js App Router**, **TypeScript**, **MongoDB Atlas (Mongoose)**, and **Socket.IO**.

Customers submit service enquiries for **Home Cleaning**, **AC Installation & Repair**, and **Plumbing & Maintenance** without logging in. Prowider validates duplicate bookings at the database level, assigns enquiries atomically to up to three eligible local businesses using persistent fair rotation and monthly quota limits, and updates both the Admin Operations Dashboard and Partner Workspace in real time.

> **Sample Directory Notice:** The initial 8 seeded businesses (`UrbanCare Solutions`, `SparkleClean Services`, `HomeEase Maintenance`, `SafeHome Services`, `CoolFix AC Services`, `QuickPlumb Works`, `Prime Maintenance Co.`, `AquaFix Installations`) and synthetic enquiries are sample demonstration records flagged internally with `isSample: true`, not verified real-world companies.

---

## Features

- **Public Service Marketplace (`/`, `/request-service`)**: Dynamic service catalog from MongoDB, client & server validation (10-digit Indian mobile format), duplicate mobile + service prevention, and `PRW-xxxx` booking references.
- **Transactional Lead Allocation Engine**: MongoDB multi-document transactions with atomic quota checks, persistent round-robin rotation (`allocationCounters`), mandatory provider enforcement, inactive provider exclusion, and pending-reason tracking.
- **Admin Operations Dashboard (`/dashboard`)**: Live MongoDB aggregations for total/allocated/pending enquiries, allocation performance by service, provider quota consumption, daily enquiry & assignment volume, and pending allocation reasons.
- **Partner Workspace (`/dashboard` as Provider)**: Scoped business profile, cycle quota bar, and strictly isolated access to enquiries assigned to that provider.
- **Lead Management (`/leads`, `/leads/[id]`)**: Search by reference ID/customer/mobile/city, filter by service/allocation/lead status, column sorting, pagination, and persistent workflow status updates (`New`, `Assigned`, `Contacted`, `In Progress`, `Completed`, `Cancelled`, `Pending Allocation`).
- **Provider Directory & Management (`/providers`)**: Admin CRUD for onboarding new providers, editing business info, assigning eligible services, activating/deactivating accounts, and viewing assigned lead history.
- **Real-Time Updates (Socket.IO)**: Custom Node.js server emitting `lead:created`, `lead:assigned`, `lead:pending`, `lead:updated`, and `quota:updated` strictly after transaction commit.
- **Subscriptions & Secure Webhooks (`/subscription`)**: Pending subscription/payment creation activated exclusively via HMAC-SHA256 signed, constant-time verified, idempotent webhooks.
- **Protected Admin Test Tools (`/test-tools`)**: Single/bulk concurrent lead generation, webhook signature & idempotency simulation, and recovery retries.

---

## Architecture

```text
src/
├── app/                # Next.js App Router pages and thin API route handlers
├── frontend/           # UI components, hooks (useSocket), API client services, formatters
├── backend/
│   ├── config/         # Environment validation & cached Mongoose connection
│   ├── models/         # 10 Mongoose schemas & unique/compound indexes
│   ├── repositories/   # Mongoose queries & aggregations
│   ├── services/       # Allocation, auth, leads, providers, subscriptions, webhooks
│   ├── controllers/    # HTTP parsing, RBAC checks, structured error responses
│   ├── middleware/     # JWT cookie session auth, rate limiter, error handler
│   ├── validators/     # Zod request body validation
│   ├── sockets/        # Global Socket.IO server registry
│   └── jobs/           # Idempotent database seeding
└── shared/             # Browser- & server-safe types, Zod schemas, domain constants
scripts/                # Seed, SaaS migration, sample population, password rotation
tests/                  # Unit, controller integration, and concurrency tests
server.ts               # Custom HTTP + Next.js + Socket.IO server with graceful shutdown
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript 5 |
| Styling & Icons | Tailwind CSS 4 + Lucide React |
| Charts | Recharts |
| Database & ODM | MongoDB Atlas (Replica Set) + Mongoose 9 |
| Validation | Zod 4 |
| Authentication | JWT (`jose`) in HTTP-only cookies + `bcryptjs` |
| Real-Time | Socket.IO 4 |
| Testing | Node.js test runner via `tsx --test` + Playwright (`playwright-core`) |
| Hosting Target | Render (Persistent Node.js Web Service via `render.yaml`) |

---

## Installation & Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and set your values:
   ```bash
   cp .env.example .env.local
   ```

3. **Seed initial services, admin & sample providers**:
   ```bash
   npm run seed
   ```
   *(Optional)* Populate 38 sample Maharashtra enquiries through the live allocation engine:
   ```bash
   npm run populate
   ```

4. **Start development server (Next.js + Socket.IO)**:
   ```bash
   npm run dev
   ```

5. **Run verification commands**:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   npm start
   ```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas replica-set connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Yes | Secret key used to sign/verify JWT session cookies (throws in production if unset) |
| `WEBHOOK_SECRET` | Yes | Shared secret for HMAC-SHA256 webhook signature verification |
| `NEXT_PUBLIC_APP_URL` | Yes | Public origin URL (e.g. `https://prowider.onrender.com` or `http://localhost:3000`) |
| `PORT` | Optional | HTTP listen port (defaults to `3000`; injected automatically by Render) |

---

## MongoDB Database Design

All 10 collections are defined under `src/backend/models/`:

1. `users` — Account credentials (`email`, `mobile` unique), `passwordHash`, `role` (`admin` \| `provider`), `status`.
2. `services` — Active service categories (`code`, `name` unique, `description`, `isActive`).
3. `providers` — Business profiles (`userId`, `providerCode`, `providerName` unique, `ownerName`, `city`, `servicesOffered`, `monthlyQuota`, `monthlyLeadCount`, `isActive`, `isSample`, `subscriptionStatus`).
4. `leads` — Customer enquiries (`referenceId`, `customerName`, `mobile`, `city`, `serviceId`, `description`, `allocationStatus`, `leadStatus`, `allocationFailureReason`, `isSample`). **Unique compound index** on `{ mobile: 1, serviceId: 1 }`.
5. `leadAssignments` — Lead-to-provider mappings (`leadId`, `providerId`, `monthKey`, `status`). **Unique index** on `{ leadId: 1, providerId: 1 }`.
6. `allocationCounters` — Persistent per-service round-robin index (`serviceId` unique, `rotationPosition`).
7. `subscriptions` — Provider subscription state (`providerId`, `status`, `monthlyQuota`, `startDate`, `renewalDate`).
8. `payments` — Payment records (`providerId`, `subscriptionId`, `amount`, `status`, `paymentEventId`).
9. `paymentEvents` — Webhook audit & idempotency log (`eventId` unique, `signatureValid`, `processingStatus`).
10. `notifications` — Delivery tracking & retry counts (`leadId`, `providerId`, `status`, `retryCount`, `lastError`).

---

## API Documentation

### Public Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Verifies server health and pings MongoDB Atlas (`200` or `503`) |
| `GET` | `/api/services` | Lists active service categories |
| `POST` | `/api/leads` | Submits a customer enquiry, enforces duplicate protection, and runs allocation (rate-limited) |
| `POST` | `/api/auth/login` | Authenticates email/mobile + password and sets HTTP-only cookie (rate-limited) |
| `POST` | `/api/auth/logout` | Clears session cookie |
| `GET` | `/api/auth/me` | Returns current authenticated user or `401` |
| `POST` | `/api/webhook/payment-success` | HMAC-SHA256 verified, idempotent payment webhook handler (rate-limited) |

### Authenticated & Role-Protected Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/leads` | Admin / Provider | Lists leads (Admin: all; Provider: assigned only) with search, filters, sorting, pagination & chart aggregations |
| `GET` | `/api/leads/:id` | Admin / Assigned Provider | Lead detail & assigned businesses (`403` for unassigned provider) |
| `PATCH` | `/api/leads/:id` | Admin / Assigned Provider | Updates `leadStatus` and emits `lead:updated` |
| `GET` | `/api/providers` | Admin | Lists all providers with `actualAssignments` & remaining quota |
| `POST` | `/api/providers` | Admin | Creates a new provider user, business profile & subscription |
| `GET` | `/api/providers/:id` | Admin / Self Provider | Fetches provider profile |
| `PATCH` | `/api/providers/:id` | Admin | Edits provider details, eligible services, quota, or active flag |
| `GET` | `/api/providers/:id/leads` | Admin / Self Provider | Lists assigned lead history |
| `GET` | `/api/providers/:id/quota` | Admin / Self Provider | Returns monthly quota stats |
| `GET/POST` | `/api/subscribe` | Admin / Self Provider | Reads subscription overview or creates a `pending` subscription/payment |
| `POST/GET` | `/api/allocation/*` | Admin | `process`, `pending`, and `retry` allocation recovery |
| `POST/GET` | `/api/test-tools/*` | Admin | Controlled concurrency & webhook testing actions |

---

## Lead Allocation, Quota & Concurrency

- **Service 1 (`Home Cleaning`)**: Mandatory `Provider 1` (`UrbanCare Solutions`) + 2 rotated eligible providers from `Provider 2–4` (plus any newly onboarded active providers offering Home Cleaning).
- **Service 2 (`AC Installation & Repair`)**: Mandatory `Provider 5` (`CoolFix AC Services`) + 2 rotated eligible providers from `Provider 6–8` (plus newly onboarded AC providers).
- **Service 3 (`Plumbing & Maintenance`)**: Mandatory `Provider 1` & `Provider 4` (`SafeHome Services`) + 1 rotated eligible provider from `Provider 2, 3, 5–8` (plus newly onboarded Plumbing providers).
- **Concurrency & Atomicity**: Each allocation runs inside `session.withTransaction(...)` using `Provider.findOneAndUpdate({ _id, isActive: true, $expr: { $lt: ["$monthlyLeadCount", "$monthlyQuota"] } }, { $inc: { monthlyLeadCount: 1 } }, { session })`. If any mandatory provider is inactive or at quota, or fewer than 3 unique eligible providers exist, the transaction aborts/skips assignment and marks the lead `pending` (`Pending Allocation`) with the exact failure reason recorded.

---

## Authentication & Webhook Security

- **Sessions**: HS256 JWTs signed via `jose`, stored in `httpOnly`, `sameSite: "lax"`, `secure` (on HTTPS) cookies.
- **Passwords**: Salted `bcryptjs` hashes. Rotate seeded default passwords before production release using:
  ```bash
  ADMIN_NEW_PASSWORD="..." PROVIDER_NEW_PASSWORD="..." npx tsx scripts/rotate-passwords.ts
  ```
- **Webhooks**: Raw body verified against `x-prowider-signature` via HMAC-SHA256 and `crypto.timingSafeEqual`. Invalid signatures return `401` and are logged under a `rejected_` audit key without poisoning real `eventId`s. Repeated valid `eventId`s return `200` idempotently without double-activating or double-resetting quotas.

---

## Deployment on Render

1. **Database**: Ensure your MongoDB Atlas cluster is a replica-set tier (M0+ Atlas clusters support multi-document transactions) and configure **Network Access** for Render egress IPs (or restricted VPC peering). Rotate any previously shared Atlas database passwords before launch.
2. **Render Web Service**: Connect the GitHub repository using the included [render.yaml](file:///u:/inter%20project/render.yaml):
   - **Runtime**: Node (`>=20.18.0 <25.0.0`, `.nvmrc` set to `24`)
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm start` (runs `server.ts` so Next.js and persistent Socket.IO share port `$PORT`)
   - **Health Check Path**: `/api/health`
3. **Environment Variables on Render**: Set `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, and `NEXT_PUBLIC_APP_URL` (`https://<your-service>.onrender.com`).
