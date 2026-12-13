import { describe, expect, it } from "vitest";
import {
  createBookingSchema,
  createEventSchema,
  registerSchema,
  searchEventsQuerySchema,
} from "../src/index.js";

describe("Shared Zod schemas", () => {
  it("validates event creation and normalizes category/eventCode", () => {
    const parsed = createEventSchema.parse({
      eventCode: "noc-berlin-01",
      name: "Nocturne Symphony",
      description: "An extraordinary evening of electronic and orchestral music.",
      venue: "Kraftwerk Berlin",
      category: "concert",
      dateTime: "2027-05-10T20:00:00.000Z",
      ticketPrice: 125.5,
      totalSeats: 300,
      imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    });

    expect(parsed.eventCode).toBe("NOC-BERLIN-01");
    expect(parsed.category).toBe("Concert");
  });

  it("rejects invalid ticket quantities", () => {
    expect(createBookingSchema.safeParse({ tickets: 0 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: -2 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: 1.5 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: 2 }).success).toBe(true);
  });

  it("rejects invalid price ranges in search query", () => {
    const res = searchEventsQuerySchema.safeParse({
      minPrice: 200,
      maxPrice: 50,
    });
    expect(res.success).toBe(false);
  });

  it("enforces strong passwords on registration", () => {
    expect(
      registerSchema.safeParse({
        name: "Ada",
        email: "ada@example.com",
        password: "weak",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Ada Lovelace",
        email: "ADA@EXAMPLE.COM",
        password: "Password123",
      }).success,
    ).toBe(true);
  });
});
