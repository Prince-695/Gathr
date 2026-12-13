import { Prisma, type Event, type EventCategory } from "@prisma/client";
import {
  API_ERROR_CODES,
  type AddSeatsInput,
  type CreateEventInput,
  type EventDto,
  type ListEventsQuery,
  type PaginationMeta,
  type SearchEventsQuery,
  type UpdateEventInput,
} from "@nocturne/shared";
import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError.js";
import { EventRepository } from "../repositories/event.repository.js";
import { buildPaginationMeta } from "../utils/response.js";

export function formatEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: new Prisma.Decimal(event.ticketPrice).toFixed(2),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    bookedSeats: event.totalSeats - event.availableSeats,
    imageUrl: event.imageUrl,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export class EventService {
  constructor(private readonly eventRepo = new EventRepository()) {}

  async listUpcomingEvents(
    query: ListEventsQuery,
  ): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const { items, totalItems } = await this.eventRepo.listUpcoming(query);
    return {
      events: items.map(formatEventDto),
      meta: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async searchEvents(
    query: SearchEventsQuery,
  ): Promise<{ events: EventDto[]; meta: PaginationMeta }> {
    const { items, totalItems } = await this.eventRepo.search(query);
    return {
      events: items.map(formatEventDto),
      meta: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async getEventById(id: string): Promise<EventDto> {
    const event = await this.eventRepo.findById(id);
    if (!event) {
      throw new NotFoundError("Event not found");
    }
    return formatEventDto(event);
  }

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    const normalizedCode = input.eventCode.trim().toUpperCase();
    const existing = await this.eventRepo.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError(
        `Event code "${normalizedCode}" is already in use`,
        API_ERROR_CODES.DUPLICATE_EVENT_CODE,
      );
    }

    const created = await this.eventRepo.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      description: input.description.trim(),
      venue: input.venue.trim(),
      category: input.category as EventCategory,
      dateTime: new Date(input.dateTime),
      ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      imageUrl: input.imageUrl.trim(),
    });

    return formatEventDto(created);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }

    if (input.eventCode) {
      const normalizedCode = input.eventCode.trim().toUpperCase();
      if (normalizedCode !== existing.eventCode) {
        const duplicate = await this.eventRepo.findByEventCode(normalizedCode);
        if (duplicate) {
          throw new ConflictError(
            `Event code "${normalizedCode}" is already in use`,
            API_ERROR_CODES.DUPLICATE_EVENT_CODE,
          );
        }
      }
    }

    let nextTotalSeats: number | undefined;
    let nextAvailableSeats: number | undefined;

    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new ValidationError(
          `Total capacity (${input.totalSeats}) cannot be lower than already booked tickets (${bookedSeats})`,
          [
            {
              field: "totalSeats",
              message: `Minimum allowed capacity is ${bookedSeats}`,
            },
          ],
        );
      }
      nextTotalSeats = input.totalSeats;
      nextAvailableSeats = input.totalSeats - bookedSeats;
    }

    const updated = await this.eventRepo.update(id, {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode.trim().toUpperCase() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category as EventCategory } : {}),
      ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
        : {}),
      ...(nextTotalSeats !== undefined ? { totalSeats: nextTotalSeats } : {}),
      ...(nextAvailableSeats !== undefined ? { availableSeats: nextAvailableSeats } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl.trim() } : {}),
    });

    return formatEventDto(updated);
  }

  async addSeats(id: string, input: AddSeatsInput): Promise<EventDto> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }
    const updated = await this.eventRepo.addSeats(id, input.seats);
    return formatEventDto(updated);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("Event not found");
    }

    const bookingCount = await this.eventRepo.countBookingsForEvent(id);
    if (bookingCount > 0) {
      throw new ConflictError(
        "Cannot delete an event with existing booking records. Historical booking records must be preserved.",
        API_ERROR_CODES.EVENT_HAS_BOOKINGS,
      );
    }

    await this.eventRepo.deleteById(id);
  }
}
