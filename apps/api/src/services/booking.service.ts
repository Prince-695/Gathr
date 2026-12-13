import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import {
  API_ERROR_CODES,
  type BookingDto,
  type CreateBookingInput,
  type ListBookingsQuery,
  type PaginationMeta,
} from "@nocturne/shared";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors/AppError.js";
import {
  BookingRepository,
  type BookingWithEvent,
  type BookingWithEventAndUser,
} from "../repositories/booking.repository.js";
import { generateBookingReference } from "../utils/crypto.js";
import { buildPaginationMeta } from "../utils/response.js";

export function formatBookingDto(
  booking: BookingWithEvent | BookingWithEventAndUser,
): BookingDto {
  const now = new Date();
  const canCancel = booking.status === "CONFIRMED" && booking.event.dateTime > now;

  return {
    id: booking.id,
    bookingReference: booking.bookingReference,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    ticketPriceAtBooking: new Prisma.Decimal(booking.ticketPriceAtBooking).toFixed(2),
    totalPrice: new Prisma.Decimal(booking.totalPrice).toFixed(2),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    updatedAt: booking.updatedAt.toISOString(),
    canCancel,
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      dateTime: booking.event.dateTime.toISOString(),
      imageUrl: booking.event.imageUrl,
    },
    ...("user" in booking && booking.user ? { user: booking.user } : {}),
  };
}

export class BookingService {
  constructor(private readonly bookingRepo = new BookingRepository()) {}

  async bookTickets(
    userId: string,
    eventId: string,
    input: CreateBookingInput,
  ): Promise<BookingDto> {
    const created = await this.bookingRepo.bookTicketsTransaction(
      userId,
      eventId,
      input.tickets,
      (lockedEvent) => {
        if (!lockedEvent) {
          throw new NotFoundError("Event not found");
        }

        if (lockedEvent.dateTime <= new Date()) {
          throw new ConflictError(
            "Booking is closed because this event has already started",
            API_ERROR_CODES.EVENT_STARTED,
          );
        }

        if (lockedEvent.availableSeats < input.tickets) {
          throw new ConflictError(
            lockedEvent.availableSeats === 0
              ? "This event is sold out"
              : `Only ${lockedEvent.availableSeats} seat(s) remaining for this event`,
            API_ERROR_CODES.INSUFFICIENT_SEATS,
          );
        }

        const unitPrice = new Decimal(lockedEvent.ticketPrice.toString());
        const total = unitPrice.mul(input.tickets).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        return {
          bookingReference: generateBookingReference(),
          ticketPriceAtBooking: new Prisma.Decimal(unitPrice.toFixed(2)),
          totalPrice: new Prisma.Decimal(total.toFixed(2)),
        };
      },
    );

    return formatBookingDto(created);
  }

  async getMyBookings(
    userId: string,
    query: ListBookingsQuery,
  ): Promise<{ bookings: BookingDto[]; meta: PaginationMeta }> {
    const { items, totalItems } = await this.bookingRepo.listByUser(userId, query);
    return {
      bookings: items.map(formatBookingDto),
      meta: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
    const updated = await this.bookingRepo.cancelBookingTransaction(
      bookingId,
      (lockedBooking) => {
        if (!lockedBooking) {
          throw new NotFoundError("Booking not found");
        }

        if (lockedBooking.userId !== userId) {
          throw new ForbiddenError("You can only cancel your own bookings");
        }

        if (lockedBooking.status === "CANCELLED") {
          throw new ConflictError(
            "This booking has already been cancelled",
            API_ERROR_CODES.ALREADY_CANCELLED,
          );
        }

        if (lockedBooking.event.dateTime <= new Date()) {
          throw new ConflictError(
            "Cancellation is no longer permitted after the event has started",
            API_ERROR_CODES.CANCELLATION_WINDOW_CLOSED,
          );
        }
      },
    );

    return formatBookingDto(updated);
  }
}
