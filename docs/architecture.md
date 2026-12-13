# NOCTURNE Architecture & Engineering Decisions

## 1. System Overview

NOCTURNE is a full-stack Event Ticket Booking Platform structured as a `pnpm` monorepo with strict TypeScript contracts shared across frontend and backend:

- `packages/shared` (`@nocturne/shared`): Canonical Zod schemas, DTO interfaces, constants, and API error codes.
- `apps/api` (`@nocturne/api`): Layered Express + Prisma + PostgreSQL REST API with OpenAPI 3.0 Swagger docs.
- `apps/web` (`@nocturne/web`): React 19 + Vite + Tailwind CSS + Radix UI + TanStack React Query + Zustand client application.

```
[ Browser / React 19 SPA ]
   │  (Axios + Memory Access JWT + httpOnly Refresh Cookie)
   ▼
[ Express API (Helmet, CORS, Rate Limit, Zod Validation) ]
   │
   ├──► AuthController ──► AuthService ──► UserRepository / RefreshTokenRepository
   ├──► EventController ──► EventService ──► EventRepository
   ├──► BookingController ──► BookingService ──► BookingRepository (FOR UPDATE Tx)
   └──► AdminController ──► AdminService ──► Prisma Aggregations
   │
   ▼
[ PostgreSQL 16 (CHECK constraints, B-tree indexes, Row-Level Locks) ]
```

## 2. Layered Backend Responsibilities

1. **Routes & Middleware**: Declarative Express routers attach `authRateLimiter`, `authenticate`, `requireRole("ADMIN")`, and `validateRequest(...)` before controllers run.
2. **Controllers**: Thin HTTP adapters extracting validated inputs/cookies, calling services, managing `httpOnly` refresh cookies, and returning `{ success, message, data, meta }`.
3. **Services**: Pure domain business rules (password hashing, token rotation, event code uniqueness, capacity guards, decimal-safe pricing, cancellation eligibility, ownership checks).
4. **Repositories**: Prisma data-access encapsulation including raw SQL `SELECT ... FOR UPDATE` transactions.
5. **Centralized Error Handling**: `errorHandler` maps `AppError`, `ZodError`, and Prisma errors (`P2002`, `P2003`, `P2025`) to consistent error envelopes without leaking stack traces or DB internals.

## 3. Transactional Integrity & Concurrency Control

### Atomic Ticket Booking (`POST /api/events/:id/book`)
1. Opens a PostgreSQL transaction via `prisma.$transaction`.
2. Acquires an exclusive row-level lock on the target event row (`SELECT ... FROM events WHERE id = $1::uuid FOR UPDATE`). Concurrent booking requests for the same event serialize cleanly at the row lock.
3. Validates event existence (`404`), start time (`dateTime > now`, else `409 EVENT_STARTED`), and sufficient capacity (`availableSeats >= tickets`, else `409 INSUFFICIENT_SEATS`).
4. Computes `totalPrice = ticketPrice * tickets` using `decimal.js` (`ROUND_HALF_UP`, 2 decimal places) — never IEEE-754 floating point.
5. Decrements `availableSeats` and inserts the `Booking` with `ticketPriceAtBooking` historical snapshot.
6. Database `CHECK` constraints (`available_seats >= 0`, `available_seats <= total_seats`) act as an unbreakable final invariant.

### Atomic Cancellation & Seat Restoration (`POST /api/bookings/:id/cancel`)
1. Opens a PostgreSQL transaction locking the booking row (`FOR UPDATE`) and then the associated event row (`FOR UPDATE`).
2. Verifies ownership (`booking.userId === currentUser.id`, else `403`), non-duplicate cancellation (`status !== CANCELLED`, else `409`), and cancellation window (`event.dateTime > now`, else `409`).
3. Atomically sets `status = CANCELLED`, `cancelledAt = now()`, and increments `event.availableSeats` by `booking.tickets`.

## 4. Event Deletion & Referential Integrity Policy

Historical booking records represent financial and audit history and must **never** be silently destroyed (`ON DELETE RESTRICT` on `bookings.user_id` and `bookings.event_id`).
- If an event has zero bookings (`bookingCount === 0`), `DELETE /api/events/:id` deletes it (`200`).
- If an event has existing bookings (`bookingCount > 0`), `DELETE /api/events/:id` returns `409 Conflict` (`EVENT_HAS_BOOKINGS`), preserving historical records.

## 5. Authentication & Token Strategy

- **Access Token**: Short-lived JWT (`15m`) held strictly in client memory (`useAuthStore`), sent in `Authorization: Bearer` headers. Never written to `localStorage`.
- **Refresh Token**: Signed JWT (`7d`) with unique `jti`, stored **hashed** (`SHA-256`) in `refresh_tokens`, delivered exclusively via `httpOnly`, `SameSite=Lax`, `Path=/api/auth` cookie (`Secure` in production).
- **Token Rotation & Revocation**: Every `POST /api/auth/refresh` revokes the previous token row and issues a new token pair; `POST /api/auth/logout` revokes the token row and clears the cookie.

## 6. Timezone & Currency Strategy

- All timestamps (`date_time`, `booked_at`, `cancelled_at`) use PostgreSQL `TIMESTAMPTZ(6)` in UTC, serialized as ISO-8601 UTC strings, and formatted cleanly in the user's locale on the frontend.
- All monetary values use `DECIMAL(10, 2)` in PostgreSQL, `Prisma.Decimal` / `decimal.js` in Node.js, and fixed-2-decimal currency strings in JSON DTOs.
