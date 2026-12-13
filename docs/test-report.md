# NOCTURNE Test & Coverage Report

All suites below were executed against isolated test environments (`nocturne_test` PostgreSQL 16 database for API integration and Playwright E2E; MSW for frontend component integration).

## Summary

| Suite | Runner | Files | Tests | Status | Statement Coverage |
| --- | --- | --- | --- | --- | --- |
| `@nocturne/shared` | Vitest | 1 | 4 | Passed | — |
| `@nocturne/api` (Unit + Integration) | Vitest + Supertest | 7 | 33 | Passed | 85.29% (Lines 85.29%, Funcs 92.70%, Branch 74.29%) |
| `@nocturne/web` (Unit + Component) | Vitest + RTL + MSW | 3 | 7 | Passed | 67.14% (Lines 67.14%, Funcs 49.23%, Branch 66.14%) |
| `@nocturne/web` (Full-Stack E2E) | Playwright (Chromium) | 1 | 2 | Passed | Covered end-to-end against live API + PostgreSQL |

## Verified Critical Scenarios

- **Concurrency & Anti-Oversell (`apps/api/tests/integration/bookings.integration.test.ts`)**: 8 concurrent `Promise.all` booking requests of 2 tickets each on a 5-seat event result in exactly 2 confirmations (`4` tickets total), 6 `409 Conflict` rejections, and `availableSeats === 1`.
- **Pricing Snapshot & Cancellation Restoration**: Ticket price changes after booking never alter historical `ticketPriceAtBooking` or `totalPrice`; cancelling restores seats atomically and rejects duplicate or cross-user (IDOR) cancellations.
- **Event Capacity & Deletion Integrity**: Reducing `totalSeats` below booked count returns `400`; deleting an event with bookings returns `409 Conflict` to preserve historical booking records; deleting an eligible event with zero bookings succeeds (`200`).
- **E2E Journeys (`apps/web/tests/e2e/journeys.spec.ts`)**:
  1. Customer registration -> discovery -> search -> booking 3 tickets -> My Bookings -> cancellation -> verified seat restoration (`320 Available`).
  2. Admin sign-in -> create event -> edit event -> add 25 seats (`125 / 125`) -> delete eligible event -> mobile responsive check.
