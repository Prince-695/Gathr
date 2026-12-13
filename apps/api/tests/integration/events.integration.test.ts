import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { prisma } from "../../src/config/prisma.js";
import { app, createAndLoginUser, resetTestDatabase } from "./helpers.js";

describe("Events API (integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("enforces admin RBAC and prevents duplicate event codes", async () => {
    const regularUser = await createAndLoginUser({ email: "user@nocturne.events", role: "USER" });
    const admin = await createAndLoginUser({ email: "admin@nocturne.events", role: "ADMIN" });

    const payload = {
      eventCode: "NOC-TEST-01",
      name: "Midnight Resonance",
      description: "Live modular electronics in a subterranean vault.",
      venue: "Tresor Berlin",
      category: "Concert",
      dateTime: new Date(Date.now() + 7 * 86400_000).toISOString(),
      ticketPrice: 75.5,
      totalSeats: 100,
      imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    };

    const userCreate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${regularUser.accessToken}`)
      .send(payload);
    expect(userCreate.status).toBe(403);

    const adminCreate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send(payload);
    expect(adminCreate.status).toBe(201);
    expect(adminCreate.body.data.event.availableSeats).toBe(100);

    const dupCreate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send(payload);
    expect(dupCreate.status).toBe(409);
  });

  it("lists only upcoming events by default and supports multi-criteria search", async () => {
    const admin = await createAndLoginUser({ email: "admin@nocturne.events", role: "ADMIN" });

    // Create a past event directly in DB to verify default upcoming filter
    await prisma.event.create({
      data: {
        eventCode: "NOC-PAST-01",
        name: "Archived Gala",
        description: "Already happened in the past.",
        venue: "Old Hall",
        category: "Theatre",
        dateTime: new Date(Date.now() - 86400_000),
        ticketPrice: 60,
        totalSeats: 50,
        availableSeats: 50,
        imageUrl: "https://images.unsplash.com/photo-1503095396549-807759245b35",
      },
    });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-CONF-01",
        name: "Architecture Summit",
        description: "Systems architecture conference in London.",
        venue: "Barbican London",
        category: "Conference",
        dateTime: new Date(Date.now() + 10 * 86400_000).toISOString(),
        ticketPrice: 220,
        totalSeats: 150,
        imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87",
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-CONC-01",
        name: "Ambient Echoes",
        description: "Late night ambient concert in Berlin.",
        venue: "Kraftwerk Berlin",
        category: "Concert",
        dateTime: new Date(Date.now() + 15 * 86400_000).toISOString(),
        ticketPrice: 45,
        totalSeats: 200,
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
      });

    const listRes = await request(app).get("/api/events");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.events).toHaveLength(2);
    expect(listRes.body.meta.totalItems).toBe(2);

    const searchByCat = await request(app).get("/api/events/search?category=Concert&maxPrice=60");
    expect(searchByCat.status).toBe(200);
    expect(searchByCat.body.data.events).toHaveLength(1);
    expect(searchByCat.body.data.events[0].eventCode).toBe("NOC-CONC-01");

    const invalidPriceRange = await request(app).get("/api/events/search?minPrice=300&maxPrice=100");
    expect(invalidPriceRange.status).toBe(400);
  });

  it("allows adding seats, rejects capacity reduction below booked seats, and protects booked events from deletion", async () => {
    const admin = await createAndLoginUser({ email: "admin@nocturne.events", role: "ADMIN" });
    const buyer = await createAndLoginUser({ email: "buyer@nocturne.events", role: "USER" });

    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-CAP-01",
        name: "Chamber Futures",
        description: "Intimate chamber ensemble performance.",
        venue: "Elbphilharmonie",
        category: "Concert",
        dateTime: new Date(Date.now() + 5 * 86400_000).toISOString(),
        ticketPrice: 90,
        totalSeats: 10,
        imageUrl: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4",
      });
    const eventId = createRes.body.data.event.id as string;

    // Book 4 seats
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${buyer.accessToken}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);

    // Attempt reducing totalSeats to 3 (< 4 booked) -> 400
    const badCapRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({ totalSeats: 3 });
    expect(badCapRes.status).toBe(400);

    // Add 5 seats -> totalSeats = 15, availableSeats = 11
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({ seats: 5 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.data.event.totalSeats).toBe(15);
    expect(addSeatsRes.body.data.event.availableSeats).toBe(11);

    // Deleting event with existing booking fails (preserves historical bookings)
    const delBooked = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${admin.accessToken}`);
    expect(delBooked.status).toBe(409);

    // Create a fresh event with no bookings and delete it cleanly
    const freshRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-ELIGIBLE-01",
        name: "Eligible For Deletion",
        description: "Event with zero bookings that can be deleted.",
        venue: "Studio X",
        category: "Workshop",
        dateTime: new Date(Date.now() + 5 * 86400_000).toISOString(),
        ticketPrice: 50,
        totalSeats: 20,
        imageUrl: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04",
      });
    const freshId = freshRes.body.data.event.id as string;

    const delOk = await request(app)
      .delete(`/api/events/${freshId}`)
      .set("Authorization", `Bearer ${admin.accessToken}`);
    expect(delOk.status).toBe(200);
  });
});
