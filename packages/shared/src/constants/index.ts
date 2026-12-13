export const USER_ROLES = ["USER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CORE_EVENT_CATEGORIES = ["Concert", "Conference", "Sports", "Theatre"] as const;
export const EVENT_CATEGORIES = [
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Workshop",
  "Exhibition",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const BOOKING_STATUSES = ["CONFIRMED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const EVENT_SORT_FIELDS = ["dateTime", "ticketPrice", "availableSeats", "createdAt", "name"] as const;
export type EventSortField = (typeof EVENT_SORT_FIELDS)[number];

export const SORT_ORDERS = ["asc", "desc"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export const API_ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  DUPLICATE_EMAIL: "DUPLICATE_EMAIL",
  DUPLICATE_EVENT_CODE: "DUPLICATE_EVENT_CODE",
  INSUFFICIENT_SEATS: "INSUFFICIENT_SEATS",
  EVENT_STARTED: "EVENT_STARTED",
  EVENT_HAS_BOOKINGS: "EVENT_HAS_BOOKINGS",
  INVALID_CAPACITY_REDUCTION: "INVALID_CAPACITY_REDUCTION",
  ALREADY_CANCELLED: "ALREADY_CANCELLED",
  CANCELLATION_WINDOW_CLOSED: "CANCELLATION_WINDOW_CLOSED",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];
