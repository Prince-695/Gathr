import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { EventService } from "../../src/services/event.service.js";
import { ConflictError, NotFoundError, ValidationError } from "../../src/errors/AppError.js";

function makeEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    eventCode: "NOC-SYMPHONY-01",
    name: "Nocturne Symphony",
    description: "An editorial electronic and orchestral showcase.",
    venue: "Kraftwerk Berlin",
    category: "Concert",
    dateTime: new Date("2027-06-15T20:00:00.000Z"),
    ticketPrice: new Prisma.Decimal("125.00"),
    totalSeats: 200,
    availableSeats: 150,
    imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("EventService (unit)", () => {
  const eventRepo = {
    findById: vi.fn(),
    findByEventCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    addSeats: vi.fn(),
    deleteById: vi.fn(),
    countBookingsForEvent: vi.fn(),
    listUpcoming: vi.fn(),
    search: vi.fn(),
  };

  let eventService: EventService;

  beforeEach(() => {
    vi.clearAllMocks();
    eventService = new EventService(eventRepo as never);
  });

  it("creates an event and sets availableSeats equal to totalSeats", async () => {
    eventRepo.findByEventCode.mockResolvedValue(null);
    eventRepo.create.mockImplementation(async (data) => makeEvent({ ...data, availableSeats: data.totalSeats }));

    const created = await eventService.createEvent({
      eventCode: "NOC-SYMPHONY-01",
      name: "Nocturne Symphony",
      description: "An editorial electronic and orchestral showcase.",
      venue: "Kraftwerk Berlin",
      category: "Concert",
      dateTime: "2027-06-15T20:00:00.000Z",
      ticketPrice: 125.5,
      totalSeats: 200,
      imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    });

    expect(eventRepo.create).toHaveBeenCalledOnce();
    expect(created.availableSeats).toBe(200);
    expect(created.bookedSeats).toBe(0);
  });

  it("rejects duplicate eventCode on creation", async () => {
    eventRepo.findByEventCode.mockResolvedValue(makeEvent());

    await expect(
      eventService.createEvent({
        eventCode: "NOC-SYMPHONY-01",
        name: "Duplicate",
        description: "Duplicate description for event.",
        venue: "Berlin",
        category: "Concert",
        dateTime: "2027-06-15T20:00:00.000Z",
        ticketPrice: 50,
        totalSeats: 100,
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("rejects reducing totalSeats below already booked seats", async () => {
    // totalSeats = 200, availableSeats = 150 -> 50 booked seats
    eventRepo.findById.mockResolvedValue(makeEvent({ totalSeats: 200, availableSeats: 150 }));

    await expect(
      eventService.updateEvent("22222222-2222-4222-8222-222222222222", {
        totalSeats: 40,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("recalculates availableSeats when totalSeats increases or decreases validly", async () => {
    // 50 booked seats (200 - 150). Updating totalSeats to 250 => availableSeats = 200
    eventRepo.findById.mockResolvedValue(makeEvent({ totalSeats: 200, availableSeats: 150 }));
    eventRepo.update.mockImplementation(async (_id, data) => makeEvent({ ...data }));

    const updated = await eventService.updateEvent("22222222-2222-4222-8222-222222222222", {
      totalSeats: 250,
    });

    expect(eventRepo.update).toHaveBeenCalledWith(
      "22222222-2222-4222-8222-222222222222",
      expect.objectContaining({
        totalSeats: 250,
        availableSeats: 200,
      }),
    );
    expect(updated.availableSeats).toBe(200);
  });

  it("adds seats to an existing event", async () => {
    eventRepo.findById.mockResolvedValue(makeEvent({ totalSeats: 200, availableSeats: 20 }));
    eventRepo.addSeats.mockResolvedValue(makeEvent({ totalSeats: 250, availableSeats: 70 }));

    const result = await eventService.addSeats("22222222-2222-4222-8222-222222222222", { seats: 50 });
    expect(eventRepo.addSeats).toHaveBeenCalledWith("22222222-2222-4222-8222-222222222222", 50);
    expect(result.totalSeats).toBe(250);
    expect(result.availableSeats).toBe(70);
  });

  it("rejects deleting an event that has historical or active bookings", async () => {
    eventRepo.findById.mockResolvedValue(makeEvent());
    eventRepo.countBookingsForEvent.mockResolvedValue(3);

    await expect(
      eventService.deleteEvent("22222222-2222-4222-8222-222222222222"),
    ).rejects.toThrow(ConflictError);
    expect(eventRepo.deleteById).not.toHaveBeenCalled();
  });

  it("deletes an eligible event with zero bookings", async () => {
    eventRepo.findById.mockResolvedValue(makeEvent());
    eventRepo.countBookingsForEvent.mockResolvedValue(0);
    eventRepo.deleteById.mockResolvedValue(undefined);

    await eventService.deleteEvent("22222222-2222-4222-8222-222222222222");
    expect(eventRepo.deleteById).toHaveBeenCalledWith("22222222-2222-4222-8222-222222222222");
  });

  it("throws NotFoundError when getting non-existent event", async () => {
    eventRepo.findById.mockResolvedValue(null);
    await expect(eventService.getEventById("missing")).rejects.toThrow(NotFoundError);
  });
});
