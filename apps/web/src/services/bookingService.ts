import type {
  ApiSuccessResponse,
  BookingDto,
  CreateBookingInput,
  PaginationMeta,
} from "@nocturne/shared";
import { apiClient } from "./apiClient";

export const bookingService = {
  async book(eventId: string, input: CreateBookingInput): Promise<BookingDto> {
    const res = await apiClient.post<ApiSuccessResponse<{ booking: BookingDto }>>(
      `/events/${eventId}/book`,
      input,
    );
    return res.data.data.booking;
  },

  async myBookings(params: {
    page?: number;
    limit?: number;
    status?: "CONFIRMED" | "CANCELLED";
  } = {}): Promise<{ bookings: BookingDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<
      ApiSuccessResponse<{ bookings: BookingDto[] }, PaginationMeta>
    >("/bookings/me", { params });
    return {
      bookings: res.data.data.bookings,
      meta: res.data.meta!,
    };
  },

  async cancel(bookingId: string): Promise<BookingDto> {
    const res = await apiClient.post<ApiSuccessResponse<{ booking: BookingDto }>>(
      `/bookings/${bookingId}/cancel`,
    );
    return res.data.data.booking;
  },
};
