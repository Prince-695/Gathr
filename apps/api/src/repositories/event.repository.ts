import { Prisma, type Event, type EventCategory } from "@prisma/client";
import type { ListEventsQuery, SearchEventsQuery } from "@nocturne/shared";
import { prisma } from "../config/prisma.js";

export interface CreateEventRecordInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string;
}

export interface UpdateEventRecordInput {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  ticketPrice?: Prisma.Decimal;
  totalSeats?: number;
  availableSeats?: number;
  imageUrl?: string;
}

export class EventRepository {
  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async create(input: CreateEventRecordInput): Promise<Event> {
    return prisma.event.create({ data: input });
  }

  async update(id: string, input: UpdateEventRecordInput): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: input,
    });
  }

  async addSeats(id: string, seatsToAdd: number): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seatsToAdd },
        availableSeats: { increment: seatsToAdd },
      },
    });
  }

  async countBookingsForEvent(eventId: string): Promise<number> {
    return prisma.booking.count({ where: { eventId } });
  }

  async deleteById(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }

  async listUpcoming(query: ListEventsQuery): Promise<{ items: Event[]; totalItems: number }> {
    const where: Prisma.EventWhereInput = query.includePast
      ? {}
      : { dateTime: { gt: new Date() } };

    const skip = (query.page - 1) * query.limit;
    const orderBy: Prisma.EventOrderByWithRelationInput = {
      [query.sortBy]: query.sortOrder,
    };

    const [items, totalItems] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, totalItems };
  }

  async search(query: SearchEventsQuery): Promise<{ items: Event[]; totalItems: number }> {
    const conditions: Prisma.EventWhereInput[] = [];

    if (!query.includePast && !query.dateFrom) {
      conditions.push({ dateTime: { gt: new Date() } });
    }

    if (query.q) {
      conditions.push({
        OR: [
          { name: { contains: query.q, mode: "insensitive" } },
          { venue: { contains: query.q, mode: "insensitive" } },
          { description: { contains: query.q, mode: "insensitive" } },
          { eventCode: { contains: query.q, mode: "insensitive" } },
        ],
      });
    }

    if (query.venue) {
      conditions.push({ venue: { contains: query.venue, mode: "insensitive" } });
    }

    if (query.category) {
      conditions.push({ category: query.category as EventCategory });
    }

    if (query.dateFrom || query.dateTo) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (query.dateFrom) dateFilter.gte = new Date(query.dateFrom);
      if (query.dateTo) dateFilter.lte = new Date(query.dateTo);
      conditions.push({ dateTime: dateFilter });
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceFilter: Prisma.DecimalFilter = {};
      if (query.minPrice !== undefined) priceFilter.gte = new Prisma.Decimal(query.minPrice);
      if (query.maxPrice !== undefined) priceFilter.lte = new Prisma.Decimal(query.maxPrice);
      conditions.push({ ticketPrice: priceFilter });
    }

    const where: Prisma.EventWhereInput = conditions.length > 0 ? { AND: conditions } : {};
    const skip = (query.page - 1) * query.limit;
    const orderBy: Prisma.EventOrderByWithRelationInput = {
      [query.sortBy]: query.sortOrder,
    };

    const [items, totalItems] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, totalItems };
  }
}
