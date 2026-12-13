# NOCTURNE — Event Ticket Booking Platform

**NOCTURNE** is a full-stack Event Ticket Booking Platform featuring an editorial dark-first design system, atomic PostgreSQL seat reservation with row-level locking, role-based access control, and an administrative operations studio.

![NOCTURNE Landing Page](screenshots/01-landing.png)

---

## Problem Statement

Ticketing systems fail catastrophically when concurrent buyers race for limited inventory, when pricing mutates historical receipts, or when authorization and validation live only in the UI. NOCTURNE solves these challenges through:

- **Transactional Inventory Integrity**: PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) and SQL `CHECK` constraints guarantee zero overselling and atomic seat restoration on cancellation.
- **Historical Pricing Snapshots**: Every booking freezes `ticketPriceAtBooking` and computes `totalPrice` with decimal-safe arithmetic (`decimal.js` + `DECIMAL(10, 2)`).
- **Strict Separation of Concerns**: Shared Zod contracts (`@nocturne/shared`), thin Express controllers, domain service layers, Prisma repositories, and a React 19 + TanStack React Query + Zustand frontend.

---

## Features

### Attendee Experience
- **Event Discovery & Spotlight**: Editorial landing page with category collections and live featured events.
- **Search & Multi-Criteria Filtering**: Filter by keyword (`q`), category, date window, price range, and sort order — synchronized with URL query parameters and paginated.
- **Event Details & Real-Time Reservation**: Live remaining-seat counts, quantity bounds, live decimal-safe total calculation, and automatic redirect back to the intended event after authentication.
- **User Dashboard & My Bookings**: KPI summary, status filtering (`CONFIRMED` / `CANCELLED`), booking reference tracking, and safe confirmation-guarded cancellation with instant seat restoration.

### Administrative Studio (`ADMIN` Role)
- **Analytics Overview**: Confirmed revenue, tickets sold, seat inventory utilization, and Recharts category revenue visualization.
- **Catalogue Management**: Create events (enforcing unique uppercase `eventCode`), edit metadata/pricing (blocking invalid capacity reductions below already booked tickets), add seats (`POST /api/events/:id/add-seats`), and delete eligible events while preserving historical booking records (`ON DELETE RESTRICT`).
- **Platform Bookings Audit**: Paginated view of bookings across all attendees.

### Security & Reliability
- `bcrypt` password hashing, short-lived JWT access tokens held in client memory, and `SHA-256` hashed refresh tokens rotated via `httpOnly` cookies.
- Helmet security headers, strict CORS allowlist, `express-rate-limit` on `/api/auth/*`, Pino structured logging with header redaction, and centralized error responses without stack trace leakage.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI Primitives, Lucide React, Zustand, TanStack React Query, React Hook Form, Zod, React Router, Framer Motion, Recharts, Sonner, date-fns, Axios
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL 16 (Neon compatible), Zod, JWT (`jsonwebtoken`), `bcrypt`, `decimal.js`, Helmet, CORS, `express-rate-limit`, Pino, Swagger UI (`openapi 3.0.3`)
- **Testing & Tooling**: Vitest, Supertest, React Testing Library, MSW, Playwright, ESLint, Prettier, pnpm workspaces, GitHub Actions CI, Docker Compose

---

## Architecture & Folder Structure

See [docs/architecture.md](docs/architecture.md) and [docs/api-contract.md](docs/api-contract.md) for deep technical details.

```text
Gathr/
├── apps/
│   ├── api/                    # Express REST API, Prisma schema & migrations, Vitest + Supertest tests
│   └── web/                    # React 19 SPA, Nocturne design system, RTL + MSW & Playwright E2E tests
├── packages/
│   └── shared/                 # Shared Zod validation schemas, DTO contracts, and error codes
├── docs/                       # Architecture, Phase 0 plan, API contract, and test report
├── prompts/                    # Unmodified AI conversation transcript history
├── screenshots/                # Live desktop & mobile screenshots captured during Playwright E2E
├── scripts/                    # Database initialization helpers
├── .github/workflows/ci.yml    # Automated typecheck, lint, test, and build pipeline
├── docker-compose.yml          # Local PostgreSQL 16 service with dev & isolated test databases
└── .env.example                # Environment variable template
```

---

## Database Design

Normalized PostgreSQL schema managed with Prisma (`apps/api/prisma/schema.prisma`) and augmented with SQL `CHECK` constraints (`apps/api/prisma/migrations/20261213150000_init/migration.sql`):

- **`users`**: `id (UUID PK)`, `name`, `email (UNIQUE)`, `password_hash`, `role (USER | ADMIN)`, timestamps.
- **`refresh_tokens`**: `id (UUID PK)`, `token_hash (UNIQUE)`, `user_id (FK -> users.id CASCADE)`, `expires_at`, `revoked_at`, `created_at`.
- **`events`**: `id (UUID PK)`, `event_code (UNIQUE)`, `name`, `description`, `venue`, `category`, `date_time (TIMESTAMPTZ)`, `ticket_price (DECIMAL(10,2))`, `total_seats`, `available_seats`, `image_url`, timestamps. Enforces `available_seats >= 0`, `available_seats <= total_seats`, `total_seats > 0`, `ticket_price >= 0`.
- **`bookings`**: `id (UUID PK)`, `booking_reference (UNIQUE)`, `user_id (FK -> users.id RESTRICT)`, `event_id (FK -> events.id RESTRICT)`, `tickets`, `ticket_price_at_booking`, `total_price`, `status (CONFIRMED | CANCELLED)`, `booked_at`, `cancelled_at`, `updated_at`.

---

## API Documentation

Interactive Swagger/OpenAPI documentation is served live by the backend at:
- **Swagger UI**: `http://localhost:4000/api/docs`
- **OpenAPI JSON**: `http://localhost:4000/api/docs.json`

Core endpoints:
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Events**: `GET /api/events`, `GET /api/events/search`, `GET /api/events/:id`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`
- **Bookings**: `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`
- **Admin**: `GET /api/admin/overview`, `GET /api/admin/bookings`

---

## Local Setup & Running

### 1. Prerequisites
- Node.js `>= 22`
- pnpm `>= 10`
- PostgreSQL 16 (via `docker compose`, Podman, or Neon PostgreSQL)

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Update `DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `SEED_ADMIN_*` credentials in `.env`.

### 3. Start PostgreSQL
```bash
docker compose up -d
```
*(Creates both `nocturne_dev` and `nocturne_test` automatically via `scripts/init-test-db.sql`.)*

### 4. Install Dependencies & Generate Prisma Client
```bash
pnpm install
pnpm --filter @nocturne/api db:generate
```

### 5. Run Database Migrations & Seed
```bash
pnpm --filter @nocturne/api exec prisma migrate deploy
TEST_DATABASE_URL="postgresql://nocturne:nocturne_dev_pass@localhost:5432/nocturne_test?schema=public" \
  DATABASE_URL="postgresql://nocturne:nocturne_dev_pass@localhost:5432/nocturne_test?schema=public" \
  pnpm --filter @nocturne/api exec prisma migrate deploy
pnpm db:seed
```

### 6. Run Backend & Frontend
```bash
# Run both API (:4000) and Web (:5173) concurrently
pnpm dev

# Or individually:
pnpm dev:api
pnpm dev:web
```

---

## Running Tests & Coverage

```bash
# Run all Shared, API (unit + PostgreSQL integration), and Web (Vitest + RTL + MSW) tests
pnpm test

# Run API coverage report
pnpm --filter @nocturne/api test:coverage

# Run Web coverage report
pnpm --filter @nocturne/web test:coverage

# Run full-stack Playwright E2E journeys against isolated nocturne_test DB
pnpm test:e2e

# Typecheck, ESLint, and production build
pnpm typecheck && pnpm lint && pnpm build
```

See [docs/test-report.md](docs/test-report.md) for the complete observed test and coverage breakdown (`33` API tests at `85.29%` statement coverage, `7` Web unit/component tests, `4` shared schema tests, and `2` full-stack Playwright E2E journeys passing).

---

## Screenshots

| Event Discovery (`/`) | Event Details & Booking (`/events/:id`) |
| :---: | :---: |
| ![Landing](screenshots/01-landing.png) | ![Event Detail](screenshots/03-event-detail.png) |

| My Bookings (`/bookings`) | Admin Operations Studio (`/admin`) |
| :---: | :---: |
| ![My Bookings](screenshots/04-my-bookings.png) | ![Admin Dashboard](screenshots/05-admin-dashboard.png) |

| Catalogue Mobile (`390px`) |
| :---: |
| ![Mobile Events](screenshots/06-mobile-events.png) |

---

## Deployment Notes

- **Database**: Compatible with managed PostgreSQL / Neon (`DATABASE_URL` with `?sslmode=require`). Run `pnpm --filter @nocturne/api exec prisma migrate deploy` during release.
- **API (`apps/api`)**: Build with `pnpm --filter @nocturne/shared build && pnpm --filter @nocturne/api build` and start with `node apps/api/dist/server.js`. Set `NODE_ENV=production`, strong `JWT_*` secrets, and `CORS_ORIGIN` to the deployed frontend origin.
- **Frontend (`apps/web`)**: Build with `pnpm --filter @nocturne/web build` (`dist/` static bundle) and set `VITE_API_BASE_URL` to your deployed API `/api` URL.

---

## Known Limitations

- Single-tier general admission pricing per event (seated section/row maps are out of scope for this assessment).
- Password reset emails and payment gateway charges are not wired (payments are modeled as instant confirmation with decimal-safe price snapshots).
- When running locally with rootless Podman instead of Docker Desktop, PostgreSQL can be started via `podman run` using the credentials in `.env.example`.

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)** — AI coding agent used inside the IDE workspace for architecture planning, Test-Driven Development scaffolding, frontend/backend implementation, debugging test failures, and documentation.

### How AI Was Used Across Development
- **Phase 0 & Architecture**: Structured the requirement breakdown, Prisma relational schema, SQL `CHECK` constraint strategy, and OpenAPI contract.
- **Backend & TDD**: Generated initial unit tests (Red phase) and implemented layered Express controllers, services, and Prisma repositories with `SELECT ... FOR UPDATE` row-level locking, followed by Supertest integration and concurrency tests.
- **Frontend & Design System**: Built the dark-first NOCTURNE CSS token system, Radix UI primitives, TanStack React Query hooks, Zustand session store, React Hook Form + Zod forms, Recharts analytics, and MSW component tests.
- **E2E Verification & Hardening**: Authored Playwright E2E specs, diagnosed timing/strict-selector issues from failure traces, and fixed visual polish issues spotted in captured screenshots (eager hero image loading, duplicate native date icon removal, badge backdrop contrast, and Recharts tooltip cursor styling).

### Review & Validation Process
- Every generated file was verified via strict TypeScript compilation (`tsc --noEmit`), ESLint (`eslint .`), Vitest unit & real-PostgreSQL integration tests (including 8-way concurrent booking stress tests), React Testing Library + MSW tests, Playwright headless Chromium E2E runs, and manual visual inspection of every captured screenshot.
- Original unmodified session history is recorded in [`prompts/`](prompts/README.md), and every AI-assisted commit carries the `Co-authored-by` trailer.

### Personal Reflection
Working iteratively in small verified phases — locking down the shared Zod contracts and PostgreSQL transactional locking tests before building the UI — prevented schema drift and caught real edge cases (like async mutation completion timing during route transitions and native browser date-picker icon duplication) early rather than after integration.
