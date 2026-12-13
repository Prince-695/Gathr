import Decimal from "decimal.js";
import type {
  AdminOverviewDto,
  BookingDto,
  EventCategory,
  ListBookingsQuery,
  PaginationMeta,
} from "@nocturne/shared";
import { EVENT_CATEGORIES } from "@nocturne/shared";
import { prisma } from "../config/prisma.js";
import { BookingRepository } from "../repositories/booking.repository.js";
import { buildPaginationMeta } from "../utils/response.js";
import { formatBookingDto } from "./booking.service.js";

export class AdminService {
  constructor(private readonly bookingRepo = new BookingRepository()) {}

  async getOverview(): Promise<AdminOverviewDto> {
    const now = new Date();
    const [events, bookingStats, confirmedRevenueAgg, confirmedBookingsByEvent] =
      await Promise.all([
        prisma.event.findMany({
          select: {
            id: true,
            category: true,
            dateTime: true,
            totalSeats: true,
            availableSeats: true,
          },
        }),
        prisma.booking.groupBy({
          by: ["status"],
          _count: { _all: true },
          _sum: { tickets: true },
        }),
        prisma.booking.aggregate({
          where: { status: "CONFIRMED" },
          _sum: { totalPrice: true },
        }),
        prisma.booking.groupBy({
          by: ["eventId"],
          where: { status: "CONFIRMED" },
          _sum: { tickets: true, totalPrice: true },
        }),
      ]);

    const eventCategoryMap = new Map<string, EventCategory>();
    const categoryStats = new Map<
      EventCategory,
      { eventCount: number; ticketsSold: number; revenue: Decimal }
    >();

    for (const cat of EVENT_CATEGORIES) {
      categoryStats.set(cat, { eventCount: 0, ticketsSold: 0, revenue: new Decimal(0) });
    }

    let upcomingEvents = 0;
    let totalInventorySeats = 0;
    let availableInventorySeats = 0;

    for (const evt of events) {
      if (evt.dateTime > now) {
        upcomingEvents += 1;
      }
      totalInventorySeats += evt.totalSeats;
      availableInventorySeats += evt.availableSeats;
      eventCategoryMap.set(evt.id, evt.category);
      const entry = categoryStats.get(evt.category);
      if (entry) {
        entry.eventCount += 1;
      }
    }

    for (const row of confirmedBookingsByEvent) {
      const cat = eventCategoryMap.get(row.eventId);
      if (!cat) continue;
      const entry = categoryStats.get(cat);
      if (!entry) continue;
      entry.ticketsSold += row._sum.tickets ?? 0;
      if (row._sum.totalPrice) {
        entry.revenue = entry.revenue.plus(row._sum.totalPrice.toString());
      }
    }

    let confirmedBookings = 0;
    let cancelledBookings = 0;
    let ticketsSold = 0;

    for (const stat of bookingStats) {
      if (stat.status === "CONFIRMED") {
        confirmedBookings = stat._count._all;
        ticketsSold = stat._sum.tickets ?? 0;
      } else if (stat.status === "CANCELLED") {
        cancelledBookings = stat._count._all;
      }
    }

    const totalRevenue = confirmedRevenueAgg._sum.totalPrice
      ? new Decimal(confirmedRevenueAgg._sum.totalPrice.toString()).toFixed(2)
      : "0.00";

    return {
      totalEvents: events.length,
      upcomingEvents,
      totalBookings: confirmedBookings + cancelledBookings,
      confirmedBookings,
      cancelledBookings,
      totalInventorySeats,
      availableInventorySeats,
      ticketsSold,
      confirmedRevenue: totalRevenue,
      categoryBreakdown: EVENT_CATEGORIES.map((category) => {
        const entry = categoryStats.get(category)!;
        return {
          category,
          eventCount: entry.eventCount,
          ticketsSold: entry.ticketsSold,
          revenue: entry.revenue.toFixed(2),
        };
      }).filter((item) => item.eventCount > 0 || item.ticketsSold > 0),
    };
  }

  async listAllBookings(
    query: ListBookingsQuery,
  ): Promise<{ bookings: BookingDto[]; meta: PaginationMeta }> {
    const { items, totalItems } = await this.bookingRepo.listAllForAdmin(query);
    return {
      bookings: items.map(formatBookingDto),
      meta: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }
}
