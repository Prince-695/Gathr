import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { BookingService } from "../../src/services/booking.service.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../src/errors/AppError.js";

function makeFutureEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    eventCode: "NOC-OPERA-01",
    name: "Midnight Opera",
    description: "Late night avant-garde opera.",
    venue: "Barbican Hall",
    category: "Theatre",
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    ticketPrice: new Prisma.Decimal("89.95"),
    totalSeats: 100,
    availableSeats: 10,
    imageUrl: "https://images.unsplash.com/photo-1503095396549-807759245b35",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("BookingService (unit)", () => {
  const bookingRepo = {
    bookTicketsTransaction: vi.fn(),
    cancelBookingTransaction: vi.fn(),
    listByUser: vi.fn(),
  };

  let bookingService: BookingService;

  beforeEach(() => {
    vi.clearAllMocks();
    bookingService = new BookingService(bookingRepo as never);
  });

  it("books tickets with decimal-safe totalPrice calculation", async () => {
    const futureEvent = makeFutureEvent({ ticketPrice: new Prisma.Decimal("19.99"), availableSeats: 10 });
    bookingRepo.bookTicketsTransaction.mockImplementation(async (userId, eventId, tickets, callback) => {
      const prepared = callback(futureEvent);
      return {
        id: "booking-1",
        bookingReference: prepared.bookingReference,
        userId,
        eventId,
        tickets,
        ticketPriceAtBooking: prepared.ticketPriceAtBooking,
        totalPrice: prepared.totalPrice,
        status: "CONFIRMED",
        bookedAt: new Date(),
        cancelledAt: null,
        updatedAt: new Date(),
        event: { ...futureEvent, availableSeats: futureEvent.availableSeats - tickets },
      };
    });

    const result = await bookingService.bookTickets(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
      { tickets: 3 },
    );

    expect(result.totalPrice).toBe("59.97");
    expect(result.ticketPriceAtBooking).toBe("19.99");
    expect(result.tickets).toBe(3);
    expect(result.canCancel).toBe(true);
  });

  it("throws NotFoundError if event does not exist during booking", async () => {
    bookingRepo.bookTicketsTransaction.mockImplementation(async (_u, _e, _t, callback) => callback(null));

    await expect(
      bookingService.bookTickets("u1", "missing-event", { tickets: 2 }),
    ).rejects.toThrow(NotFoundError);
  });

  it("rejects booking for an event that has already started", async () => {
    const pastEvent = makeFutureEvent({ dateTime: new Date(Date.now() - 60_000) });
    bookingRepo.bookTicketsTransaction.mockImplementation(async (_u, _e, _t, callback) => callback(pastEvent));

    await expect(
      bookingService.bookTickets("u1", pastEvent.id, { tickets: 1 }),
    ).rejects.toThrow(ConflictError);
  });

  it("rejects booking when requested tickets exceed availableSeats", async () => {
    const lowSeatsEvent = makeFutureEvent({ availableSeats: 2 });
    bookingRepo.bookTicketsTransaction.mockImplementation(async (_u, _e, _t, callback) => callback(lowSeatsEvent));

    await expect(
      bookingService.bookTickets("u1", lowSeatsEvent.id, { tickets: 3 }),
    ).rejects.toThrow(ConflictError);
  });

  it("cancels an eligible booking and restores seats", async () => {
    const futureEvent = makeFutureEvent({ availableSeats: 8 });
    const existing = {
      id: "b1",
      bookingReference: "NOC-1234",
      userId: "owner-user-id",
      eventId: futureEvent.id,
      tickets: 2,
      ticketPriceAtBooking: new Prisma.Decimal("50.00"),
      totalPrice: new Prisma.Decimal("100.00"),
      status: "CONFIRMED",
      bookedAt: new Date(),
      cancelledAt: null,
      updatedAt: new Date(),
      event: futureEvent,
    };

    bookingRepo.cancelBookingTransaction.mockImplementation(async (_bookingId, validate) => {
      validate(existing);
      return {
        ...existing,
        status: "CANCELLED",
        cancelledAt: new Date(),
        event: { ...futureEvent, availableSeats: 10 },
      };
    });

    const cancelled = await bookingService.cancelBooking("owner-user-id", "b1");
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.canCancel).toBe(false);
  });

  it("rejects cancellation by another user (IDOR protection)", async () => {
    const futureEvent = makeFutureEvent();
    bookingRepo.cancelBookingTransaction.mockImplementation(async (_bookingId, validate) =>
      validate({
        id: "b1",
        bookingReference: "NOC-1234",
        userId: "owner-user-id",
        eventId: futureEvent.id,
        tickets: 2,
        ticketPriceAtBooking: new Prisma.Decimal("50.00"),
        totalPrice: new Prisma.Decimal("100.00"),
        status: "CONFIRMED",
        bookedAt: new Date(),
        cancelledAt: null,
        updatedAt: new Date(),
        event: futureEvent,
      }),
    );

    await expect(
      bookingService.cancelBooking("attacker-user-id", "b1"),
    ).rejects.toThrow(ForbiddenError);
  });

  it("rejects duplicate cancellation of an already cancelled booking", async () => {
    const futureEvent = makeFutureEvent();
    bookingRepo.cancelBookingTransaction.mockImplementation(async (_bookingId, validate) =>
      validate({
        id: "b1",
        bookingReference: "NOC-1234",
        userId: "owner-user-id",
        eventId: futureEvent.id,
        tickets: 2,
        ticketPriceAtBooking: new Prisma.Decimal("50.00"),
        totalPrice: new Prisma.Decimal("100.00"),
        status: "CANCELLED",
        bookedAt: new Date(),
        cancelledAt: new Date(),
        updatedAt: new Date(),
        event: futureEvent,
      }),
    );

    await expect(
      bookingService.cancelBooking("owner-user-id", "b1"),
    ).rejects.toThrow(ConflictError);
  });

  it("rejects cancellation after the event has started", async () => {
    const pastEvent = makeFutureEvent({ dateTime: new Date(Date.now() - 10_000) });
    bookingRepo.cancelBookingTransaction.mockImplementation(async (_bookingId, validate) =>
      validate({
        id: "b1",
        bookingReference: "NOC-1234",
        userId: "owner-user-id",
        eventId: pastEvent.id,
        tickets: 2,
        ticketPriceAtBooking: new Prisma.Decimal("50.00"),
        totalPrice: new Prisma.Decimal("100.00"),
        status: "CONFIRMED",
        bookedAt: new Date(),
        cancelledAt: null,
        updatedAt: new Date(),
        event: pastEvent,
      }),
    );

    await expect(
      bookingService.cancelBooking("owner-user-id", "b1"),
    ).rejects.toThrow(ConflictError);
  });
});
