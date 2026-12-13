import { Prisma, type Booking, type Event } from "@prisma/client";
import type { ListBookingsQuery } from "@nocturne/shared";
import { prisma } from "../config/prisma.js";

export type BookingWithEvent = Booking & { event: Event };
export type BookingWithEventAndUser = Booking & {
  event: Event;
  user: { id: string; name: string; email: string };
};

export interface PreparedBookingData {
  bookingReference: string;
  ticketPriceAtBooking: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
}

interface LockedEventRow {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: Event["category"];
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

interface LockedBookingRow {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
  status: Booking["status"];
  bookedAt: Date;
  cancelledAt: Date | null;
  updatedAt: Date;
}

export class BookingRepository {
  async bookTicketsTransaction(
    userId: string,
    eventId: string,
    tickets: number,
    validateAndPrepare: (lockedEvent: Event | null) => PreparedBookingData,
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<LockedEventRow[]>`
        SELECT
          id,
          event_code AS "eventCode",
          name,
          description,
          venue,
          category,
          date_time AS "dateTime",
          ticket_price AS "ticketPrice",
          total_seats AS "totalSeats",
          available_seats AS "availableSeats",
          image_url AS "imageUrl",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM events
        WHERE id = ${eventId}::uuid
        FOR UPDATE
      `;

      const lockedEvent = rows[0] ?? null;
      const prepared = validateAndPrepare(lockedEvent);

      await tx.event.update({
        where: { id: eventId },
        data: {
          availableSeats: { decrement: tickets },
        },
      });

      return tx.booking.create({
        data: {
          bookingReference: prepared.bookingReference,
          userId,
          eventId,
          tickets,
          ticketPriceAtBooking: prepared.ticketPriceAtBooking,
          totalPrice: prepared.totalPrice,
          status: "CONFIRMED",
        },
        include: {
          event: true,
        },
      });
    });
  }

  async cancelBookingTransaction(
    bookingId: string,
    validateLocked: (lockedBooking: BookingWithEvent | null) => void,
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const bookingRows = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT
          id,
          booking_reference AS "bookingReference",
          user_id AS "userId",
          event_id AS "eventId",
          tickets,
          ticket_price_at_booking AS "ticketPriceAtBooking",
          total_price AS "totalPrice",
          status,
          booked_at AS "bookedAt",
          cancelled_at AS "cancelledAt",
          updated_at AS "updatedAt"
        FROM bookings
        WHERE id = ${bookingId}::uuid
        FOR UPDATE
      `;

      const lockedBooking = bookingRows[0] ?? null;
      if (!lockedBooking) {
        validateLocked(null);
        throw new Error("Expected validateLocked to throw on null booking");
      }

      const eventRows = await tx.$queryRaw<LockedEventRow[]>`
        SELECT
          id,
          event_code AS "eventCode",
          name,
          description,
          venue,
          category,
          date_time AS "dateTime",
          ticket_price AS "ticketPrice",
          total_seats AS "totalSeats",
          available_seats AS "availableSeats",
          image_url AS "imageUrl",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM events
        WHERE id = ${lockedBooking.eventId}::uuid
        FOR UPDATE
      `;

      const lockedEvent = eventRows[0];
      if (!lockedEvent) {
        validateLocked(null);
        throw new Error("Expected validateLocked to throw on missing event");
      }

      validateLocked({
        ...lockedBooking,
        event: lockedEvent,
      });

      await tx.event.update({
        where: { id: lockedEvent.id },
        data: {
          availableSeats: { increment: lockedBooking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: lockedBooking.id },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
        },
        include: {
          event: true,
        },
      });
    });
  }

  async listByUser(
    userId: string,
    query: ListBookingsQuery,
  ): Promise<{ items: BookingWithEvent[]; totalItems: number }> {
    const where: Prisma.BookingWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: { event: true },
        orderBy: { bookedAt: "desc" },
        skip,
        take: query.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, totalItems };
  }

  async listAllForAdmin(
    query: ListBookingsQuery,
  ): Promise<{ items: BookingWithEventAndUser[]; totalItems: number }> {
    const where: Prisma.BookingWhereInput = query.status ? { status: query.status } : {};
    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: {
          event: true,
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { bookedAt: "desc" },
        skip,
        take: query.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, totalItems };
  }
}
