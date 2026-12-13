import type { EventListParams, EventSearchParams } from "@/services/eventService";

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  events: {
    all: ["events"] as const,
    list: (params: EventListParams) => ["events", "list", params] as const,
    search: (params: EventSearchParams) => ["events", "search", params] as const,
    detail: (id: string) => ["events", "detail", id] as const,
  },
  bookings: {
    all: ["bookings"] as const,
    me: (params: { page?: number; limit?: number; status?: string }) =>
      ["bookings", "me", params] as const,
  },
  admin: {
    overview: ["admin", "overview"] as const,
    bookings: (params: { page?: number; limit?: number; status?: string }) =>
      ["admin", "bookings", params] as const,
  },
};
