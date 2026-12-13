# Phase 0 — Architecture, Schema, API Contract & Roadmap

## 1. Assessment Requirement Breakdown

### Functional Scope
1. **Authentication & Authorization**
   - Registration (`POST /api/auth/register`), Login (`POST /api/auth/login`), Logout (`POST /api/auth/logout`), Token Refresh (`POST /api/auth/refresh`), Current User (`GET /api/auth/me`).
   - Roles: `USER`, `ADMIN` (role cannot be self-assigned during registration).
   - Security: `bcrypt` password hashing, short-lived JWT access tokens (15m) held in memory on the client, opaque/JWT refresh tokens rotated via `httpOnly` cookies and persisted hashed in PostgreSQL, rate limiting on auth routes, Helmet headers, strict CORS, Zod validation, and zero exposure of `passwordHash` or internal errors.
   - Initial admin account created via controlled `prisma/seed.ts` using environment variables (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME`).

2. **Event Management**
   - Fields: `id`, `eventCode` (unique), `name`, `description`, `venue`, `category` (`Concert`, `Conference`, `Sports`, `Theatre`, plus extensible categories), `dateTime` (UTC timestamptz), `ticketPrice` (`Decimal(10, 2)`), `totalSeats`, `availableSeats`, `imageUrl`, `createdAt`, `updatedAt`.
   - Public discovery (`GET /api/events`) returns upcoming events (`dateTime > now`) with pagination and sorting.
   - Search & filter (`GET /api/events/search`) supports `q` (name/venue/description/code), `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `includePast` (for admin), `sortBy`, `sortOrder`, `page`, `limit`.
   - Admin CRUD: Create (`POST /api/events`), Update (`PUT /api/events/:id`), Delete (`DELETE /api/events/:id`), Add Seats (`POST /api/events/:id/add-seats`).
   - Constraints:
     - Unique `eventCode` enforced in Zod/service and PostgreSQL `UNIQUE` index.
     - Updating `totalSeats` cannot reduce `totalSeats` below `bookedSeats = totalSeats - availableSeats`.
     - Deleting an event uses `ON DELETE RESTRICT` on bookings: events with zero bookings are eligible for deletion; events with existing bookings return `409 Conflict` so historical booking records are never silently destroyed.

3. **Ticket Booking & Cancellation**
   - Book (`POST /api/events/:id/book`): authenticated user requests integer `tickets >= 1`. Runs inside a PostgreSQL transaction locking the event row (`SELECT ... FOR UPDATE`), verifies event exists, has not started (`dateTime > NOW()`), and `availableSeats >= tickets`, computes `totalPrice` with decimal-safe arithmetic (`Decimal`), decrements `availableSeats`, and inserts a `Booking` with `ticketPriceAtBooking` snapshot.
   - My Bookings (`GET /api/bookings/me`): returns authenticated user's bookings with event metadata and cancellation eligibility.
   - Cancel (`POST /api/bookings/:id/cancel`): runs inside a transaction locking the booking + event rows, verifies ownership (`booking.userId === req.user.id`), verifies booking is `CONFIRMED` (cannot cancel twice), verifies event has not started, sets `status = CANCELLED`, and restores `availableSeats`.
   - Admin Analytics (`GET /api/admin/overview`, `GET /api/admin/bookings`): aggregates total events, upcoming events, total/confirmed/cancelled bookings, total inventory, tickets sold, and revenue from confirmed bookings.

---

## 2. Architecture Proposal

### Monorepo Layout (`pnpm` workspaces)
- `packages/shared`: `@nocturne/shared` — shared Zod schemas, TypeScript contracts, category/role/status enums, and pagination/API envelope types consumed by both `api` and `web`.
- `apps/api`: `@nocturne/api` — layered Express 5 / Node 24 TypeScript API:
  - `config/`: env validation (Zod), logger (Pino), Swagger/OpenAPI spec.
  - `errors/`: typed `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
  - `middleware/`: `authenticate`, `requireRole`, `validateRequest`, `rateLimiter`, `errorHandler`, `requestLogger`.
  - `repositories/`: Prisma data-access layer (`user.repository`, `refreshToken.repository`, `event.repository`, `booking.repository`) including transactional row-locking methods.
  - `services/`: pure business logic (`auth.service`, `event.service`, `booking.service`, `admin.service`).
  - `controllers/`: thin HTTP adapters mapping requests/cookies to services and returning the canonical response envelope `{ success, message, data, meta }`.
  - `routes/`: modular Express routers mounted under `/api`.
- `apps/web`: `@nocturne/web` — React 19 + TypeScript + Vite SPA:
  - `styles/tokens.css` & `index.css`: Nocturne dark-first design tokens (`#08090D`, `#C6F36A`, `#F5F3EE`) integrated with Tailwind CSS and custom shadcn-style Radix primitives.
  - `components/ui/` & `components/domain/`: accessible reusable UI primitives and domain cards (`EventCard`, `BookingCard`, `EventPoster`, `StatCard`, `FilterBar`, `DataTable`, `ConfirmationDialog`, etc.).
  - `services/`: Axios HTTP client with in-memory access token attachment and single-flight `/api/auth/refresh` 401 retry queue.
  - `stores/`: Zustand client-only state (`authSession` ephemeral in-memory access token + user state, UI preferences/drawer state).
  - `features/`: `auth`, `events`, `bookings`, `admin`, `dashboard`, `landing` backed by TanStack React Query.

---

## 3. Database Schema Proposal (PostgreSQL + Prisma)

- **`users`**: `id (uuid PK)`, `name`, `email (unique)`, `password_hash`, `role (Role: USER | ADMIN)`, `created_at`, `updated_at`.
- **`refresh_tokens`**: `id (uuid PK)`, `token_hash (unique)`, `user_id (FK -> users.id ON DELETE CASCADE)`, `expires_at`, `revoked_at`, `created_at`. Index on `(user_id, revoked_at)`.
- **`events`**: `id (uuid PK)`, `event_code (unique)`, `name`, `description`, `venue`, `category (EventCategory)`, `date_time (timestamptz)`, `ticket_price (decimal(10,2))`, `total_seats (int)`, `available_seats (int)`, `image_url`, `created_at`, `updated_at`.
  - Indexes: `event_code (unique)`, `date_time`, `category`, `ticket_price`, `(date_time, category)`.
  - SQL `CHECK` constraints: `total_seats > 0`, `available_seats >= 0`, `available_seats <= total_seats`, `ticket_price >= 0`.
- **`bookings`**: `id (uuid PK)`, `booking_reference (unique)`, `user_id (FK -> users.id ON DELETE RESTRICT)`, `event_id (FK -> events.id ON DELETE RESTRICT)`, `tickets (int)`, `ticket_price_at_booking (decimal(10,2))`, `total_price (decimal(10,2))`, `status (BookingStatus: CONFIRMED | CANCELLED)`, `booked_at`, `cancelled_at`, `updated_at`.
  - Indexes: `user_id`, `event_id`, `status`, `(user_id, status)`, `(user_id, booked_at)`.
  - SQL `CHECK` constraints: `tickets > 0`, `ticket_price_at_booking >= 0`, `total_price >= 0`.

### Timezone & Currency Strategy
- All event timestamps (`date_time`) are stored in PostgreSQL `TIMESTAMPTZ` (UTC), transmitted as ISO-8601 UTC strings, and formatted in the user's locale or explicit event timezone on the frontend with `date-fns`.
- All monetary values use `DECIMAL(10, 2)` in PostgreSQL and `decimal.js` (`Prisma.Decimal`) on the backend — never native floating-point arithmetic.

---

## 4. API Contract

Standard response envelope:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": {}
}
```

Error envelope:
```json
{
  "success": false,
  "message": "Human-readable error message",
  "error": {
    "code": "ERROR_CODE",
    "details": []
  }
}
```

### Endpoints
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET /api/auth/me`
- **Events**: `GET /api/events`, `GET /api/events/search`, `GET /api/events/:id`, `POST /api/events` (ADMIN), `PUT /api/events/:id` (ADMIN), `DELETE /api/events/:id` (ADMIN), `POST /api/events/:id/add-seats` (ADMIN)
- **Bookings**: `POST /api/events/:id/book` (AUTH), `GET /api/bookings/me` (AUTH), `POST /api/bookings/:id/cancel` (AUTH)
- **Admin Analytics**: `GET /api/admin/overview` (ADMIN), `GET /api/admin/bookings` (ADMIN)
- **Docs & Health**: `GET /api/health`, `GET /api/docs`, `GET /api/docs.json`

---

## 5. Design System Proposal — NOCTURNE

- **Theme**: Dark-first editorial luxury (`#08090D` deep ink, `#0D1017` elevated bg, `#121722` surface, `#191F2B` elevated surface, `rgba(255,255,255,0.09)` hairline borders).
- **Accent**: Electric lime `#C6F36A` / `#A6E85B` with `#08090D` high-contrast ink foreground; semantic `#38C98B` success, `#F5B94C` warning, `#F16D76` danger, `#79AFFF` info.
- **Typography**: `Space Grotesk` (display/headings, tight tracking), `Inter` (UI/body, `tabular-nums` for prices/counts), `Instrument Serif` (editorial accent callouts).
- **Tokenization**: CSS custom properties in `tokens.css` mapped into Tailwind v4 `@theme` and Radix-backed UI primitives.

---

## 6. Implementation Roadmap & TDD Strategy

1. **Phase 1 — Foundation**: pnpm workspace, TypeScript strict configs, ESLint/Prettier, `packages/shared`, `docker-compose.yml`, `.env.example`, PostgreSQL container startup.
2. **Phase 2 — Backend & Database (TDD)**:
   - Write Prisma schema + initial SQL migration (with `CHECK` constraints).
   - Red-Green-Refactor unit tests (Vitest) for `auth.service`, `event.service`, `booking.service`, `admin.service`.
   - Integration tests (Supertest against isolated `nocturne_test` PostgreSQL DB) covering auth flows, RBAC, CRUD, search/pagination, concurrent `Promise.all` bookings proving zero overselling, cancellation & seat restoration, and error edges.
3. **Phase 3 — Design System**: Nocturne CSS tokens, typography, Radix-backed UI components, domain components, responsive shell.
4. **Phase 4 & 5 — Frontend & Integration (TDD)**: Vitest + React Testing Library + MSW tests for auth forms, event search/filters, booking flow, My Bookings cancellation, and Admin controls; real API integration across all 7 screens.
5. **Phase 6 & 7 — Verification & Delivery**: Playwright E2E user + admin journeys against live stack, coverage & test reports, live browser screenshots in `screenshots/`, architecture & README docs, AI usage & `prompts/` transparency, clean Git history.
