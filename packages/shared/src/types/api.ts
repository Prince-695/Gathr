import type { ApiErrorCode, BookingStatus, EventCategory, UserRole } from "../constants/index.js";

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiSuccessResponse<T, M = Record<string, unknown> | PaginationMeta | undefined> {
  success: true;
  message: string;
  data: T;
  meta?: M;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: ApiErrorCode;
    details?: ApiErrorDetail[];
  };
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokenPayloadDto {
  user: AuthUserDto;
  accessToken: string;
}

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  bookedSeats: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingEventSummaryDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  imageUrl: string;
}

export interface BookingDto {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  updatedAt: string;
  canCancel: boolean;
  event: BookingEventSummaryDto;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AdminOverviewDto {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalInventorySeats: number;
  availableInventorySeats: number;
  ticketsSold: number;
  confirmedRevenue: string;
  categoryBreakdown: Array<{
    category: EventCategory;
    eventCount: number;
    ticketsSold: number;
    revenue: string;
  }>;
}
