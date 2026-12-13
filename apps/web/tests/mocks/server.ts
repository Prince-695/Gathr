import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import type { AdminOverviewDto, BookingDto, EventDto } from "@nocturne/shared";

export const mockEvents: EventDto[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    eventCode: "NOC-SYMPH-01",
    name: "Klangwerk Live",
    description: "Spatial audio performance in Berlin.",
    venue: "Kraftwerk Berlin",
    category: "Concert",
    dateTime: new Date(Date.now() + 10 * 86400_000).toISOString(),
    ticketPrice: "80.00",
    totalSeats: 100,
    availableSeats: 25,
    bookedSeats: 75,
    imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    eventCode: "NOC-CONF-02",
    name: "Systems After Dark",
    description: "Distributed engineering conference.",
    venue: "Barbican London",
    category: "Conference",
    dateTime: new Date(Date.now() + 20 * 86400_000).toISOString(),
    ticketPrice: "150.00",
    totalSeats: 200,
    availableSeats: 0,
    bookedSeats: 200,
    imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const mockBookings: BookingDto[] = [
  {
    id: "44444444-4444-4444-8444-444444444444",
    bookingReference: "NOC-TEST8899",
    userId: "11111111-1111-4111-8111-111111111111",
    eventId: mockEvents[0]!.id,
    tickets: 2,
    ticketPriceAtBooking: "80.00",
    totalPrice: "160.00",
    status: "CONFIRMED",
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    updatedAt: new Date().toISOString(),
    canCancel: true,
    event: {
      id: mockEvents[0]!.id,
      eventCode: mockEvents[0]!.eventCode,
      name: mockEvents[0]!.name,
      venue: mockEvents[0]!.venue,
      category: mockEvents[0]!.category,
      dateTime: mockEvents[0]!.dateTime,
      imageUrl: mockEvents[0]!.imageUrl,
    },
  },
];

export const mockOverview: AdminOverviewDto = {
  totalEvents: 2,
  upcomingEvents: 2,
  totalBookings: 1,
  confirmedBookings: 1,
  cancelledBookings: 0,
  totalInventorySeats: 300,
  availableInventorySeats: 25,
  ticketsSold: 2,
  confirmedRevenue: "160.00",
  categoryBreakdown: [
    { category: "Concert", eventCount: 1, ticketsSold: 2, revenue: "160.00" },
  ],
};

export const handlers = [
  http.post("*/api/auth/refresh", () =>
    HttpResponse.json(
      { success: false, message: "No session", error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    ),
  ),
  http.post("*/api/auth/login", async ({ request }) => {
    const body = (await request.json()) as { email: string };
    return HttpResponse.json({
      success: true,
      message: "Logged in",
      data: {
        user: {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Elena Vance",
          email: body.email,
          role: body.email.includes("admin") ? "ADMIN" : "USER",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        accessToken: "mock-access-token",
      },
    });
  }),
  http.post("*/api/auth/register", async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string };
    return HttpResponse.json(
      {
        success: true,
        message: "Registered",
        data: {
          user: {
            id: "11111111-1111-4111-8111-111111111111",
            name: body.name,
            email: body.email,
            role: "USER",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          accessToken: "mock-access-token",
        },
      },
      { status: 201 },
    );
  }),
  http.get("*/api/events", () =>
    HttpResponse.json({
      success: true,
      message: "OK",
      data: { events: mockEvents },
      meta: {
        page: 1,
        limit: 12,
        totalItems: mockEvents.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }),
  ),
  http.get("*/api/events/search", ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.toLowerCase() ?? "";
    const category = url.searchParams.get("category");
    const filtered = mockEvents.filter((evt) => {
      if (category && evt.category !== category) return false;
      if (q && !evt.name.toLowerCase().includes(q) && !evt.venue.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return HttpResponse.json({
      success: true,
      message: "OK",
      data: { events: filtered },
      meta: {
        page: 1,
        limit: 9,
        totalItems: filtered.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
  }),
  http.get("*/api/events/:id", ({ params }) => {
    const evt = mockEvents.find((e) => e.id === params.id);
    if (!evt) {
      return HttpResponse.json(
        { success: false, message: "Event not found", error: { code: "NOT_FOUND" } },
        { status: 404 },
      );
    }
    return HttpResponse.json({ success: true, message: "OK", data: { event: evt } });
  }),
  http.post("*/api/events/:id/book", async ({ params, request }) => {
    const body = (await request.json()) as { tickets: number };
    const evt = mockEvents.find((e) => e.id === params.id)!;
    const total = (Number(evt.ticketPrice) * body.tickets).toFixed(2);
    return HttpResponse.json(
      {
        success: true,
        message: "Booked",
        data: {
          booking: {
            ...mockBookings[0]!,
            id: "55555555-5555-4555-8555-555555555555",
            bookingReference: "NOC-NEW1234",
            tickets: body.tickets,
            totalPrice: total,
          },
        },
      },
      { status: 201 },
    );
  }),
  http.get("*/api/bookings/me", () =>
    HttpResponse.json({
      success: true,
      message: "OK",
      data: { bookings: mockBookings },
      meta: {
        page: 1,
        limit: 8,
        totalItems: mockBookings.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }),
  ),
  http.post("*/api/bookings/:id/cancel", ({ params }) =>
    HttpResponse.json({
      success: true,
      message: "Cancelled",
      data: {
        booking: {
          ...mockBookings[0]!,
          id: String(params.id),
          status: "CANCELLED",
          canCancel: false,
          cancelledAt: new Date().toISOString(),
        },
      },
    }),
  ),
  http.get("*/api/admin/overview", () =>
    HttpResponse.json({
      success: true,
      message: "OK",
      data: { overview: mockOverview },
    }),
  ),
  http.get("*/api/admin/bookings", () =>
    HttpResponse.json({
      success: true,
      message: "OK",
      data: { bookings: mockBookings },
      meta: {
        page: 1,
        limit: 10,
        totalItems: mockBookings.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }),
  ),
];

export const server = setupServer(...handlers);
