# NOCTURNE REST API Contract

Base URL: `http://localhost:4000/api`  
Interactive OpenAPI / Swagger Docs: `GET /api/docs` (JSON spec at `GET /api/docs.json`)

## Standard Response Envelopes

### Success
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": {}
}
```

### Error
```json
{
  "success": false,
  "message": "Human-readable explanation",
  "error": {
    "code": "ERROR_CODE",
    "details": [{ "field": "tickets", "message": "Must book at least 1 ticket" }]
  }
}
```

## Authentication Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register `USER`, set `httpOnly` refresh cookie, return `{ user, accessToken }` |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate user, set `httpOnly` refresh cookie, return `{ user, accessToken }` |
| `POST` | `/api/auth/refresh` | Refresh Cookie | Rotate refresh token and issue fresh `{ user, accessToken }` |
| `POST` | `/api/auth/logout` | Cookie | Revoke refresh token in PostgreSQL and clear cookie |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user profile |

## Event Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List upcoming events (`page`, `limit`, `sortBy`, `sortOrder`, `includePast`) |
| `GET` | `/api/events/search` | Public | Filter by `q`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Public | Retrieve single event details by UUID |
| `POST` | `/api/events` | `ADMIN` | Create event (enforces unique uppercase `eventCode`) |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event (prevents reducing `totalSeats` below `bookedSeats`) |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete eligible event (returns `409 EVENT_HAS_BOOKINGS` if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically increment `totalSeats` and `availableSeats` |

## Booking & Admin Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Bearer JWT | Transactionally lock event row (`FOR UPDATE`), validate & book `tickets` |
| `GET` | `/api/bookings/me` | Bearer JWT | List authenticated user's bookings (`page`, `limit`, `status`) |
| `POST` | `/api/bookings/:id/cancel` | Bearer JWT | Transactionally cancel own upcoming booking & restore seats |
| `GET` | `/api/admin/overview` | `ADMIN` | Platform KPIs, seat inventory, confirmed revenue & category breakdown |
| `GET` | `/api/admin/bookings` | `ADMIN` | List all bookings across users |
