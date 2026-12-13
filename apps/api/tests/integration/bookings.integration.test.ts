import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { prisma } from "../../src/config/prisma.js";
import { app, createAndLoginUser, resetTestDatabase } from "./helpers.js";

describe("Bookings & Concurrency API (integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("prevents overselling under concurrent booking requests (PostgreSQL row locking)", async () => {
    const admin = await createAndLoginUser({ email: "admin@nocturne.events", role: "ADMIN" });
    const users = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        createAndLoginUser({ email: `concurrent${idx}@nocturne.events`, role: "USER" }),
      ),
    );

    const eventRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-RACE-01",
        name: "Limited Vault Session",
        description: "Ultra-limited capacity session testing atomic row locking.",
        venue: "Vault 9",
        category: "Concert",
        dateTime: new Date(Date.now() + 3 * 86400_000).toISOString(),
        ticketPrice: 49.95,
        totalSeats: 5,
        imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
      });

    const eventId = eventRes.body.data.event.id as string;

    // 8 users concurrently attempt to book 2 tickets each (16 requested for 5 seats)
    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set("Authorization", `Bearer ${u.accessToken}`)
          .send({ tickets: 2 }),
      ),
    );

    const successes = responses.filter((r) => r.status === 201);
    const failures = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(2);
    expect(failures).toHaveLength(6);

    const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(updatedEvent.availableSeats).toBe(1);

    const confirmedSum = await prisma.booking.aggregate({
      where: { eventId, status: "CONFIRMED" },
      _sum: { tickets: true },
    });
    expect(confirmedSum._sum.tickets).toBe(4);
  });

  it("handles booking price snapshots, cancellation, seat restoration, ownership checks, and admin overview", async () => {
    const admin = await createAndLoginUser({ email: "admin@nocturne.events", role: "ADMIN" });
    const alice = await createAndLoginUser({ email: "alice@nocturne.events", role: "USER" });
    const bob = await createAndLoginUser({ email: "bob@nocturne.events", role: "USER" });

    const eventRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({
        eventCode: "NOC-SNAP-01",
        name: "Pricing Snapshot Live",
        description: "Tests historical ticket pricing snapshot.",
        venue: "Main Hall",
        category: "Theatre",
        dateTime: new Date(Date.now() + 4 * 86400_000).toISOString(),
        ticketPrice: 33.33,
        totalSeats: 10,
        imageUrl: "https://images.unsplash.com/photo-1503095396549-807759245b35",
      });
    const eventId = eventRes.body.data.event.id as string;

    // Alice books 3 tickets at $33.33 -> $99.99
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe("99.99");
    const bookingId = bookRes.body.data.booking.id as string;

    // Admin raises price to $120.00 — Alice's booking must keep historical price
    await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .send({ ticketPrice: 120 });

    const aliceBookingsRes = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${alice.accessToken}`);
    expect(aliceBookingsRes.status).toBe(200);
    expect(aliceBookingsRes.body.data.bookings).toHaveLength(1);
    expect(aliceBookingsRes.body.data.bookings[0].ticketPriceAtBooking).toBe("33.33");
    expect(aliceBookingsRes.body.data.bookings[0].totalPrice).toBe("99.99");

    // Bob has 0 bookings and cannot cancel Alice's booking
    const bobBookingsRes = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${bob.accessToken}`);
    expect(bobBookingsRes.body.data.bookings).toHaveLength(0);

    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${bob.accessToken}`);
    expect(bobCancel.status).toBe(403);

    // Alice cancels booking -> seats restored from 7 back to 10
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${alice.accessToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe("CANCELLED");

    const afterCancelEvent = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(afterCancelEvent.availableSeats).toBe(10);

    // Duplicate cancel rejected
    const dupCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${alice.accessToken}`);
    expect(dupCancel.status).toBe(409);

    // Admin overview reflects 1 cancelled booking & $0.00 confirmed revenue
    const userOverview = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${alice.accessToken}`);
    expect(userOverview.status).toBe(403);

    const adminOverview = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${admin.accessToken}`);
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.data.overview.cancelledBookings).toBe(1);
    expect(adminOverview.body.data.overview.confirmedRevenue).toBe("0.00");
  });

  it("rejects booking and cancellation for events that have already started", async () => {
    const alice = await createAndLoginUser({ email: "alice2@nocturne.events", role: "USER" });

    const pastEvent = await prisma.event.create({
      data: {
        eventCode: "NOC-PAST-BOOK",
        name: "Past Event",
        description: "Event already started.",
        venue: "Old Venue",
        category: "Sports",
        dateTime: new Date(Date.now() - 60_000),
        ticketPrice: 50,
        totalSeats: 20,
        availableSeats: 20,
        imageUrl: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211",
      },
    });

    const bookPast = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .send({ tickets: 1 });
    expect(bookPast.status).toBe(409);

    // Existing booking on a past event cannot be cancelled
    const pastBooking = await prisma.booking.create({
      data: {
        bookingReference: "NOC-PASTBK",
        userId: alice.user.id,
        eventId: pastEvent.id,
        tickets: 2,
        ticketPriceAtBooking: 50,
        totalPrice: 100,
        status: "CONFIRMED",
      },
    });

    const cancelPast = await request(app)
      .post(`/api/bookings/${pastBooking.id}/cancel`)
      .set("Authorization", `Bearer ${alice.accessToken}`);
    expect(cancelPast.status).toBe(409);
  });
});
